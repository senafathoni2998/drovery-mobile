#!/usr/bin/env python3
"""Render every Drovery brand asset from one vector definition.

Deterministic: same input, same bytes. Outputs are committed, so no build
step depends on Python being installed.

Run: python3 scripts/generate-assets.py
"""
import cairo, math, os, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES = os.path.join(ROOT, "assets", "images")
STORE = os.path.join(ROOT, "store")
SHOTS = os.path.join(ROOT, "store", "screenshots")

# Brand palette — mirrors styles/common.ts colors.gradient.primary
TEAL = (0x14 / 255, 0xB8 / 255, 0xA6 / 255)
CYAN = (0x06 / 255, 0xB6 / 255, 0xD4 / 255)

# The green of the screens (styles/palette.ts), around a picture of one.
GREEN = (0x0A / 255, 0x85 / 255, 0x37 / 255)

# The listing in the store has one set of pictures per language. English is the default of the
# listing, and has no folder of its own.
LANGUAGES = ("", "id")

# ── Mark geometry, in an arbitrary design space centred on the origin ────────
# A side-view drone carrying a package. Stroke weights were set by the 48 px
# legibility test: anything thinner disappears at launcher size.
ROTOR_CENTRES = (-110, 110)
ROTOR_Y, ROTOR_HALF, ROTOR_W = -118, 48, 28
MAST_W, MAST_TOP, MAST_BOTTOM = 20, -118, -58
FUSELAGE = (-134, -58, 268, 46, 23)          # x, y, w, h, radius
TETHER_W, TETHER_TOP, TETHER_BOTTOM = 16, -12, 22
PACKAGE = (-74, 22, 148, 124, 24)            # x, y, w, h, radius
SEAM_W = 14

# Bounding box including stroke caps, computed once so every output can be
# fitted precisely rather than eyeballed.
_cap = max(ROTOR_W, MAST_W, TETHER_W) / 2
BBOX_X = max(abs(ROTOR_CENTRES[0]) + ROTOR_HALF + _cap, abs(FUSELAGE[0]))
BBOX_TOP = ROTOR_Y - _cap
BBOX_BOTTOM = PACKAGE[1] + PACKAGE[3]
BBOX_CY = (BBOX_TOP + BBOX_BOTTOM) / 2
BBOX_HALF_H = (BBOX_BOTTOM - BBOX_TOP) / 2
BBOX_RADIUS = math.hypot(BBOX_X, BBOX_HALF_H)   # half-diagonal, for circle fits


def rrect(cr, x, y, w, h, r):
    cr.new_sub_path()
    cr.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    cr.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    cr.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    cr.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    cr.close_path()


def draw_mark(cr, size, extent=0.72, color=(1, 1, 1), seam_color=None, fit="width"):
    """Draw the mark centred in a `size` x `size` canvas.

    fit="width"  -> the bounding box WIDTH occupies `extent` of the canvas.
    fit="circle" -> the bounding box fits inside a centred circle whose
                    DIAMETER is `extent` of the canvas. Use 0.61 for the
                    Android adaptive-icon safe zone, which guarantees no
                    clipping under any launcher mask.
    seam_color   -> colour of the package seam; None punches nothing.
    """
    scale = (extent * size / (2 * BBOX_X)) if fit == "width" \
        else (extent * size / 2) / BBOX_RADIUS

    cr.save()
    cr.translate(size / 2, size / 2)
    cr.scale(scale, scale)
    cr.translate(0, -BBOX_CY)

    cr.set_source_rgb(*color)
    cr.set_line_cap(cairo.LINE_CAP_ROUND)

    cr.set_line_width(ROTOR_W)
    for dx in ROTOR_CENTRES:
        cr.move_to(dx - ROTOR_HALF, ROTOR_Y)
        cr.line_to(dx + ROTOR_HALF, ROTOR_Y)
    cr.stroke()

    cr.set_line_width(MAST_W)
    for dx in ROTOR_CENTRES:
        cr.move_to(dx, MAST_TOP)
        cr.line_to(dx, MAST_BOTTOM)
    cr.stroke()

    rrect(cr, *FUSELAGE)
    cr.fill()

    cr.set_line_width(TETHER_W)
    cr.move_to(0, TETHER_TOP)
    cr.line_to(0, TETHER_BOTTOM)
    cr.stroke()

    rrect(cr, *PACKAGE)
    cr.fill()

    if seam_color is not None:
        px, py, pw, ph, _ = PACKAGE
        cr.set_source_rgb(*seam_color)
        cr.set_line_width(SEAM_W)
        cr.set_line_cap(cairo.LINE_CAP_BUTT)
        cr.move_to(px, py + ph * 0.32)
        cr.line_to(px + pw, py + ph * 0.32)
        cr.stroke()
        cr.move_to(0, py)
        cr.line_to(0, py + ph * 0.32)
        cr.stroke()

    cr.restore()


def gradient_fill(cr, size):
    g = cairo.LinearGradient(0, 0, size, size)
    g.add_color_stop_rgb(0, *TEAL)
    g.add_color_stop_rgb(1, *CYAN)
    cr.set_source(g)
    cr.paint()


def surface(size):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    return s, cairo.Context(s)


def write(surf, *parts):
    path = os.path.join(*parts)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    surf.write_to_png(path)
    print("wrote", os.path.relpath(path, ROOT))


def store_assets():
    """Play listing graphics. Dimensions are fixed by Google and not negotiable:
    icon 512x512, feature graphic 1024x500."""
    s, cr = surface(512)
    gradient_fill(cr, 512)
    draw_mark(cr, 512, extent=0.72, seam_color=TEAL, fit="width")
    write(s, STORE, "icon-512.png")

    # Feature graphic — 1024x500, so it needs its own surface, not surface().
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, 1024, 500)
    cr = cairo.Context(surf)
    g = cairo.LinearGradient(0, 0, 1024, 500)
    g.add_color_stop_rgb(0, *TEAL)
    g.add_color_stop_rgb(1, *CYAN)
    cr.set_source(g)
    cr.paint()

    # Mark on the left, wordmark on the right. draw_mark centres itself on
    # (size/2, size/2) — passing size=500 on a 1024x500 canvas already places
    # it at x=250, which is where we want it. Do NOT add a translate here.
    # At extent=0.60 the mark spans x 100..400, clearing the text at x=430.
    draw_mark(cr, 500, extent=0.60, seam_color=None, fit="width")

    cr.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    cr.set_source_rgb(1, 1, 1)
    cr.set_font_size(92)
    cr.move_to(430, 240)
    cr.show_text("Drovery")
    cr.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    cr.set_font_size(34)
    cr.move_to(434, 300)
    cr.show_text("Drone delivery, tracked live")
    write(surf, STORE, "feature-graphic.png")


def find_app_font():
    """Let cairo find Figtree, the font of the app, which npm installs."""
    folder = os.path.join(ROOT, "node_modules", "@expo-google-fonts", "figtree", "700Bold")
    conf = os.path.join(tempfile.mkdtemp(prefix="drovery-fonts-"), "fonts.conf")
    with open(conf, "w", encoding="utf-8") as fh:
        fh.write(
            '<?xml version="1.0"?><fontconfig>'
            '<include ignore_missing="yes">/etc/fonts/fonts.conf</include>'
            f"<dir>{folder}</dir></fontconfig>"
        )
    os.environ["FONTCONFIG_FILE"] = conf
    return os.path.isdir(folder)


def read_captions(path):
    captions = {}
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            if "|" in line:
                key, text = line.strip().split("|", 1)
                captions[key.strip()] = text.strip()
    return captions


def screenshots(language):
    """Composite raw captures into captioned 1080x1920 store screenshots.

    Skipped when there are no raw captures: they are not in git, so
    `python3 scripts/generate-assets.py` stays runnable without them.
    """
    raw_dir = os.path.join(SHOTS, "raw", language)
    captions = read_captions(
        os.path.join(ROOT, "store", "listing", language, "screenshot-captions.txt")
    )

    W, H, BAND, MARGIN, RADIUS = 1080, 1920, 230, 40, 44
    for key in sorted(captions):
        src_path = os.path.join(raw_dir, f"{key}.png")
        if not os.path.isfile(src_path):
            print(f"skipping {os.path.join(language, key)}: no raw capture")
            continue

        src = cairo.ImageSurface.create_from_png(src_path)
        out = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
        cr = cairo.Context(out)
        cr.set_source_rgb(*GREEN)
        cr.paint()

        # Caption band across the top. A long one gets smaller instead of running off the edge.
        text, size = captions[key], 60
        cr.select_font_face("Figtree", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        cr.set_font_size(size)
        widest = W - 2 * MARGIN
        if cr.text_extents(text).width > widest:
            cr.set_font_size(size * widest / cr.text_extents(text).width)
        extents = cr.text_extents(text)
        cr.set_source_rgb(1, 1, 1)
        cr.move_to((W - extents.width) / 2 - extents.x_bearing, 138)
        cr.show_text(text)

        # Device capture below it, scaled to fit the remaining height.
        scale = min((W - 2 * MARGIN) / src.get_width(), (H - BAND - MARGIN) / src.get_height())
        dw, dh = src.get_width() * scale, src.get_height() * scale
        x, y = (W - dw) / 2, BAND
        rrect(cr, x, y, dw, dh, RADIUS)
        cr.clip()
        cr.translate(x, y)
        cr.scale(scale, scale)
        cr.set_source_surface(src, 0, 0)
        cr.get_source().set_filter(cairo.FILTER_BEST)
        cr.paint()

        write(out, SHOTS, language, f"{key}.png")


def main():
    # Before the first text is drawn: cairo reads the list of fonts once.
    if not find_app_font():
        raise SystemExit("Run npm install first: the captions are set in the font of the app.")

    # icon.png — full-bleed gradient, seam punched in teal. Used by iOS and as
    # the Play listing icon source.
    s, cr = surface(1024)
    gradient_fill(cr, 1024)
    draw_mark(cr, 1024, extent=0.72, seam_color=TEAL, fit="width")
    write(s, IMAGES, "icon.png")

    # Adaptive icon foreground — fitted to the 61% safe zone so no launcher
    # mask can clip a rotor tip. Transparent: the background layer sits behind.
    s, cr = surface(512)
    draw_mark(cr, 512, extent=0.61, fit="circle")
    write(s, IMAGES, "android-icon-foreground.png")

    # Adaptive icon background — gradient only, no mark.
    s, cr = surface(512)
    gradient_fill(cr, 512)
    write(s, IMAGES, "android-icon-background.png")

    # Monochrome layer for Android themed icons: silhouette only, no seam.
    # The system recolours it, so the fill colour is irrelevant; alpha is not.
    s, cr = surface(432)
    draw_mark(cr, 432, extent=0.61, fit="circle")
    write(s, IMAGES, "android-icon-monochrome.png")

    # Splash — mark on transparent. app.json renders it at imageWidth 200 over
    # a white (light) / black (dark) background.
    s, cr = surface(1024)
    draw_mark(cr, 1024, extent=0.80, color=TEAL, fit="width")
    write(s, IMAGES, "splash-icon.png")

    # Status-bar notification icon. Android discards colour and keeps ALPHA
    # only, so this MUST be a transparent silhouette. Without it the launcher
    # icon is used and renders as a solid white square.
    s, cr = surface(96)
    draw_mark(cr, 96, extent=0.86, fit="width")
    write(s, IMAGES, "notification-icon.png")

    # Web favicon.
    s, cr = surface(48)
    gradient_fill(cr, 48)
    draw_mark(cr, 48, extent=0.78, fit="width")
    write(s, IMAGES, "favicon.png")

    store_assets()
    for language in LANGUAGES:
        screenshots(language)


if __name__ == "__main__":
    main()
