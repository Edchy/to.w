// Grades every piece's cut-out to one look, as if all were photographed in the same light: the same
// mean brightness and contrast, and a neutral silver (the colour cast removed).
//
// The untouched source of each cut-out lives in the piece's originals/ folder (which the site
// doesn't read); the graded file is written as <piece>/<name>-cutout.png, the one the site uses.
// A cut-out with no original yet is moved into originals/ first. Rerun after adding or replacing one:
//
//   swift scripts/grade-cutouts.swift
//
// Pieces with real colour (gold) keep their colours: listed in KEEP_COLOUR.
import CoreImage
import Foundation
import ImageIO
import UniformTypeIdentifiers

let TARGET_BRIGHTNESS = 160.0 / 255  // mean, over the ring's opaque pixels
let TARGET_CONTRAST = 48.0 / 255     // standard deviation of brightness
let KEEP_COLOUR: Set<String> = ["golden"]
// Contrast changes at most this factor either way: pushing a soft (retouched) cut-out all the way
// brings back what the retouch smoothed away.
let MAX_CONTRAST_CHANGE = 1.5

let fm = FileManager.default
let root = URL(fileURLWithPath: "src/content/jewelry")

func stats(_ img: CGImage) -> (mean: Double, sd: Double, cast: (Double, Double, Double)) {
  let w = 400, h = max(1, Int(Double(img.height) * 400 / Double(img.width)))
  var px = [UInt8](repeating: 0, count: w * h * 4)
  let ctx = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                      space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
  var ls: [Double] = [], r = 0.0, g = 0.0, b = 0.0
  for i in stride(from: 0, to: px.count, by: 4) where px[i + 3] > 240 {
    let pr = Double(px[i]) / 255, pg = Double(px[i + 1]) / 255, pb = Double(px[i + 2]) / 255
    ls.append(0.2126 * pr + 0.7152 * pg + 0.0722 * pb); r += pr; g += pg; b += pb
  }
  let n = Double(ls.count), mean = ls.reduce(0, +) / n
  let sd = (ls.map { ($0 - mean) * ($0 - mean) }.reduce(0, +) / n).squareRoot()
  // The cast: how far each channel's mean sits from the brightness mean.
  return (mean, sd, (r / n - mean, g / n - mean, b / n - mean))
}

// Work in the same (gamma-encoded sRGB) values the stats are measured in, not Core Image's linear default.
let context = CIContext(options: [.workingColorSpace: CGColorSpace(name: CGColorSpace.sRGB)!])

let kernel = try! CIColorKernel(source: """
  kernel vec4 grade(__sample s, float mean, float k, float target, vec3 tint) {
    vec4 c = unpremultiply(s);
    vec3 rgb = (c.rgb - tint - mean) * k + target;
    return premultiply(vec4(clamp(rgb, 0.0, 1.0), c.a));
  }
  """)!

for piece in try fm.contentsOfDirectory(atPath: root.path).sorted() {
  let dir = root.appendingPathComponent(piece)
  guard let name = (try? fm.contentsOfDirectory(atPath: dir.path))?.first(where: { $0.hasSuffix("-cutout.png") }) else { continue }
  let originals = dir.appendingPathComponent("originals")
  let original = originals.appendingPathComponent(name), out = dir.appendingPathComponent(name)
  if !fm.fileExists(atPath: original.path) {
    try fm.createDirectory(at: originals, withIntermediateDirectories: true)
    try fm.moveItem(at: out, to: original)
  }
  let src = CGImageSourceCreateWithURL(original as CFURL, nil)!
  let cg = CGImageSourceCreateImageAtIndex(src, 0, nil)!
  let s = stats(cg)
  let cast = KEEP_COLOUR.contains(piece.lowercased()) ? CIVector(x: 0, y: 0, z: 0) : CIVector(x: s.cast.0, y: s.cast.1, z: s.cast.2)
  let input = CIImage(cgImage: cg)
  let graded = kernel.apply(extent: input.extent, arguments: [input, s.mean, min(max(TARGET_CONTRAST / s.sd, 1 / MAX_CONTRAST_CHANGE), MAX_CONTRAST_CHANGE), TARGET_BRIGHTNESS, cast])!
  let result = context.createCGImage(graded, from: input.extent, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB))!
  let dest = CGImageDestinationCreateWithURL(out as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(dest, result, nil)
  CGImageDestinationFinalize(dest)
  let after = stats(result)
  print(String(format: "%-8@ brightness %3.0f → %3.0f   contrast %2.0f → %2.0f", piece as NSString, s.mean * 255, after.mean * 255, s.sd * 255, after.sd * 255))
}
