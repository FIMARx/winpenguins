using WinPenguins.Engine;

namespace WinPenguins.Assets;

public sealed record BakedCrewSheet(SpriteSheet Sheet, float HeadroomFraction);

/// <summary>
/// Bakes frame-locked 32x38 (6px top headroom) pixel-art Crew role sprite sheets directly
/// onto the built-in Classic Walker and Climber frames so King, Chef, DJ, Baby, and Sleepy
/// share the exact stride bob, head slope, pixel shading, and SmoothHD EPX upscaling as Santa.
/// </summary>
internal static class CrewSpriteBaker
{
    private const int PadTop = 6;
    private const int SrcW = 32;
    private const int SrcH = 32 + PadTop;
    private const int Frames = 8;
    private const float WalkerHeadroomFraction = PadTop / 32f;

    // Measured per-frame skull crown Y on Walker.bmp (Left row, frames 0..7).
    private static readonly int[] s_headTopY = [3, 4, 3, 1, 3, 4, 3, 1];
    private static readonly int[] s_scarfWave = [0, 1, 1, 0, -1, 0, 1, 0];

    public static Dictionary<(PenguinSubType SubType, PenguinAnimationId Animation), BakedCrewSheet> BakeClassic(
        IReadOnlyDictionary<PenguinAnimationId, SpriteSheet> baseSheets,
        double scale)
    {
        var result = new Dictionary<(PenguinSubType, PenguinAnimationId), BakedCrewSheet>();
        if (!baseSheets.TryGetValue(PenguinAnimationId.Walker, out SpriteSheet? walker) ||
            !baseSheets.TryGetValue(PenguinAnimationId.SantaWalker, out SpriteSheet? santaWalker))
        {
            return result;
        }

        var paddedWalkerSpec = walker.Spec with { BaseWidth = SrcW, BaseHeight = SrcH };

        result[(PenguinSubType.Sleepy, PenguinAnimationId.Walker)] = new BakedCrewSheet(
            BuildWalkerSheet(santaWalker, paddedWalkerSpec, scale, (buf, f, hy) =>
                PaintSleepyWalker(buf, walker, f, hy)),
            WalkerHeadroomFraction);

        result[(PenguinSubType.King, PenguinAnimationId.Walker)] = new BakedCrewSheet(
            BuildWalkerSheet(walker, paddedWalkerSpec, scale, PaintKingWalker),
            WalkerHeadroomFraction);

        result[(PenguinSubType.Chef, PenguinAnimationId.Walker)] = new BakedCrewSheet(
            BuildWalkerSheet(walker, paddedWalkerSpec, scale, PaintChefWalker),
            WalkerHeadroomFraction);

        result[(PenguinSubType.DJ, PenguinAnimationId.Walker)] = new BakedCrewSheet(
            BuildWalkerSheet(walker, paddedWalkerSpec, scale, PaintDjWalker),
            WalkerHeadroomFraction);

        result[(PenguinSubType.Baby, PenguinAnimationId.Walker)] = new BakedCrewSheet(
            BuildWalkerSheet(walker, paddedWalkerSpec, scale, PaintBabyWalker),
            WalkerHeadroomFraction);

        if (baseSheets.TryGetValue(PenguinAnimationId.Climber, out SpriteSheet? baseClimber) &&
            baseSheets.TryGetValue(PenguinAnimationId.SantaClimber, out SpriteSheet? santaClimber) &&
            baseClimber.SheetPixels.Length == santaClimber.SheetPixels.Length)
        {
            var sleepyClimberPixels = new uint[santaClimber.SheetPixels.Length];
            Array.Copy(santaClimber.SheetPixels, sleepyClimberPixels, sleepyClimberPixels.Length);
            for (int i = 0; i < sleepyClimberPixels.Length; i++)
            {
                if (sleepyClimberPixels[i] != baseClimber.SheetPixels[i] && IsSantaCrimson(sleepyClimberPixels[i]))
                {
                    sleepyClimberPixels[i] = RecolorCrimsonToSleepyBlue(sleepyClimberPixels[i]);
                }
            }

            SpriteSheet sleepyClimberSheet = SpriteSheet.CreateFromPremultipliedPixels(
                santaClimber.Spec,
                santaClimber.SheetWidth,
                santaClimber.SheetHeight,
                sleepyClimberPixels,
                scale);
            result[(PenguinSubType.Sleepy, PenguinAnimationId.Climber)] = new BakedCrewSheet(sleepyClimberSheet, 0f);
        }

        return result;
    }

    public static Dictionary<(PenguinSubType SubType, PenguinAnimationId Animation), BakedCrewSheet> BakeSmoothHd(
        IReadOnlyDictionary<PenguinAnimationId, SpriteSheet> classicBaseSheets,
        double scale)
    {
        Dictionary<(PenguinSubType, PenguinAnimationId), BakedCrewSheet> classicCrew = BakeClassic(classicBaseSheets, 1.0);
        var hdCrew = new Dictionary<(PenguinSubType, PenguinAnimationId), BakedCrewSheet>(classicCrew.Count);
        foreach (((PenguinSubType, PenguinAnimationId) key, BakedCrewSheet baked) in classicCrew)
        {
            hdCrew[key] = new BakedCrewSheet(baked.Sheet.CreateSmoothHdVariant(scale), baked.HeadroomFraction);
        }

        return hdCrew;
    }

    private static SpriteSheet BuildWalkerSheet(
        SpriteSheet source,
        AnimationSpec paddedSpec,
        double scale,
        Action<uint[], int, int> paintLeftFrame)
    {
        int sw = Frames * SrcW;
        int sh = 2 * SrcH;
        var sheetPixels = new uint[sw * sh];

        for (int f = 0; f < Frames; f++)
        {
            SpriteFrame left = source.GetFrame(FacingDirection.Left, f);
            var frameBuf = new uint[SrcW * SrcH];
            if (left.Width == SrcW && left.Height == 32)
            {
                for (int y = 0; y < 32; y++)
                {
                    Array.Copy(left.Pixels, y * SrcW, frameBuf, (y + PadTop) * SrcW, SrcW);
                }
            }

            paintLeftFrame(frameBuf, f, s_headTopY[f] + PadTop);

            for (int y = 0; y < SrcH; y++)
            {
                for (int x = 0; x < SrcW; x++)
                {
                    uint px = frameBuf[y * SrcW + x];
                    sheetPixels[y * sw + f * SrcW + x] = px;
                    sheetPixels[(SrcH + y) * sw + f * SrcW + (SrcW - 1 - x)] = px;
                }
            }
        }

        return SpriteSheet.CreateFromPremultipliedPixels(paddedSpec, sw, sh, sheetPixels, scale);
    }

    private static void PaintSleepyWalker(uint[] buf, SpriteSheet baseWalker, int frame, int hy)
    {
        SpriteFrame wf = baseWalker.GetFrame(FacingDirection.Left, frame);
        if (wf.Width == SrcW && wf.Height == 32)
        {
            for (int y = 0; y < 32; y++)
            {
                for (int x = 0; x < SrcW; x++)
                {
                    int dstIdx = (y + PadTop) * SrcW + x;
                    uint sp = buf[dstIdx];
                    uint wp = wf.Pixels[y * SrcW + x];
                    if (sp != wp && IsSantaCrimson(sp))
                    {
                        buf[dstIdx] = RecolorCrimsonToSleepyBlue(sp);
                    }
                }
            }
        }

        // Tiny embroidered golden star on the side of the nightcap.
        SetPx(buf, 19, hy + 1, Rgba(255, 232, 130));
    }

    private static void PaintKingWalker(uint[] buf, int frame, int hy)
    {
        _ = frame;
        uint goldDark = Rgba(136, 84, 10);
        uint goldMid = Rgba(226, 162, 24);
        uint goldBright = Rgba(255, 214, 72);
        uint goldGlint = Rgba(255, 245, 178);
        uint velvet = Rgba(156, 24, 52);
        uint ruby = Rgba(242, 46, 82);
        uint rubyGlint = Rgba(255, 162, 180);

        for (int x = 13; x <= 20; x++)
        {
            int dy = x >= 18 ? 1 : 0;
            BlendPx(buf, x, hy + 1 + dy, 10, 8, 4, 160);
        }

        for (int x = 14; x <= 19; x++)
        {
            int dy = x >= 18 ? 1 : 0;
            SetPx(buf, x, hy - 2 + dy, velvet);
        }

        for (int x = 13; x <= 20; x++)
        {
            int dy = x >= 18 ? 1 : 0;
            uint topC = x <= 15 ? goldBright : (x <= 18 ? goldMid : goldDark);
            uint botC = x <= 14 ? goldMid : goldDark;
            SetPx(buf, x, hy - 1 + dy, topC);
            SetPx(buf, x, hy + dy, botC);
        }

        SetPx(buf, 13, hy - 2, goldBright);
        SetPx(buf, 13, hy - 3, goldGlint);
        SetPx(buf, 14, hy - 2, goldMid);

        SetPx(buf, 16, hy - 2, goldBright);
        SetPx(buf, 16, hy - 3, goldBright);
        SetPx(buf, 16, hy - 4, goldGlint);
        SetPx(buf, 17, hy - 2, goldMid);
        SetPx(buf, 17, hy - 3, goldMid);

        SetPx(buf, 19, hy - 1, goldMid);
        SetPx(buf, 20, hy - 1, goldDark);
        SetPx(buf, 20, hy - 2, goldMid);

        SetPx(buf, 15, hy - 1, rubyGlint);
        SetPx(buf, 16, hy - 1, ruby);
        SetPx(buf, 16, hy, ruby);
    }

    private static void PaintChefWalker(uint[] buf, int frame, int hy)
    {
        int lean = (frame == 1 || frame == 5) ? 1 : 0;
        uint bandDark = Rgba(136, 152, 174);
        uint bandMid = Rgba(196, 210, 226);
        uint bandLight = Rgba(234, 241, 250);
        uint puffDark = Rgba(174, 192, 214);
        uint puffMid = Rgba(232, 240, 250);
        uint puffBright = Rgba(255, 255, 255);

        for (int x = 13; x <= 20; x++)
        {
            int dy = x >= 18 ? 1 : 0;
            BlendPx(buf, x, hy + 1 + dy, 8, 12, 20, 140);
        }

        for (int x = 13; x <= 20; x++)
        {
            int dy = x >= 18 ? 1 : 0;
            uint topC = x <= 15 ? bandLight : (x <= 18 ? bandMid : bandDark);
            uint botC = x <= 15 ? bandMid : bandDark;
            SetPx(buf, x, hy - 1 + dy, topC);
            SetPx(buf, x, hy + dy, botC);
        }

        for (int x = 12; x <= 21; x++)
        {
            uint c = x <= 15 ? puffBright : (x <= 19 ? puffMid : puffDark);
            SetPx(buf, x, hy - 2, c);
            if (x >= 19)
            {
                SetPx(buf, x, hy - 1, puffDark);
            }
        }

        for (int x = 12 + lean; x <= 21 + lean; x++)
        {
            uint c = x <= 16 + lean ? puffBright : (x <= 19 + lean ? puffMid : puffDark);
            if (x == 15 + lean || x == 18 + lean)
            {
                c = puffMid;
            }

            SetPx(buf, x, hy - 3, c);
        }

        for (int x = 12 + lean; x <= 21 + lean; x++)
        {
            uint c = x <= 16 + lean ? puffBright : (x <= 19 + lean ? puffMid : puffDark);
            if (x == 18 + lean)
            {
                c = puffDark;
            }

            SetPx(buf, x, hy - 4, c);
        }

        for (int x = 13 + lean; x <= 20 + lean; x++)
        {
            uint c = x <= 17 + lean ? puffBright : puffMid;
            SetPx(buf, x, hy - 5, c);
        }

        for (int x = 14 + lean; x <= 18 + lean; x++)
        {
            SetPx(buf, x, hy - 6, puffBright);
        }
    }

    private static void PaintDjWalker(uint[] buf, int frame, int hy)
    {
        uint glassDark = Rgba(14, 20, 34);
        uint glassMid = Rgba(28, 42, 68);
        uint glassGlint = Rgba(122, 238, 255);
        uint bandDark = Rgba(18, 126, 176);
        uint bandBright = Rgba(56, 224, 255);
        uint cupRim = Rgba(20, 36, 58);
        uint cupNeon = (frame % 2 == 0) ? Rgba(255, 92, 186) : Rgba(232, 46, 148);

        int eyeY = hy + 3;

        for (int x = 12; x <= 15; x++)
        {
            SetPx(buf, x, eyeY, glassDark);
            SetPx(buf, x, eyeY + 1, x == 12 ? glassMid : glassDark);
        }

        SetPx(buf, 12, eyeY, glassGlint);
        SetPx(buf, 13, eyeY, glassMid);
        SetPx(buf, 16, eyeY + 1, glassMid);

        SetPx(buf, 15, hy - 1, bandBright);
        SetPx(buf, 16, hy - 1, bandBright);
        SetPx(buf, 17, hy, bandBright);
        SetPx(buf, 18, hy + 1, bandDark);
        SetPx(buf, 18, hy + 2, bandBright);

        const int ex = 18;
        int ey = eyeY + 1;
        SetPx(buf, ex - 1, ey - 1, cupRim);
        SetPx(buf, ex, ey - 1, bandBright);
        SetPx(buf, ex + 1, ey - 1, cupRim);
        SetPx(buf, ex - 1, ey, bandBright);
        SetPx(buf, ex, ey, cupNeon);
        SetPx(buf, ex + 1, ey, bandDark);
        SetPx(buf, ex - 1, ey + 1, bandDark);
        SetPx(buf, ex, ey + 1, cupNeon);
        SetPx(buf, ex + 1, ey + 1, cupRim);
        SetPx(buf, ex, ey + 2, cupRim);
    }

    private static void PaintBabyWalker(uint[] buf, int frame, int hy)
    {
        uint knitBright = Rgba(242, 76, 94);
        uint knitMid = Rgba(202, 42, 64);
        uint knitDark = Rgba(134, 22, 40);
        uint stripe = Rgba(255, 224, 210);

        int neckY = hy + 9;
        int wave = s_scarfWave[frame];

        for (int x = 13; x <= 20; x++)
        {
            int curve = (x >= 14 && x <= 17) ? 1 : 0;
            uint topC = x <= 15 ? knitBright : (x <= 18 ? knitMid : knitDark);
            uint botC = x <= 16 ? knitMid : knitDark;
            if (x == 15 || x == 18)
            {
                topC = stripe;
            }

            SetPx(buf, x, neckY + curve, topC);
            SetPx(buf, x, neckY + 1 + curve, botC);
        }

        const int tx = 21;
        int ty = neckY + 1;
        SetPx(buf, tx, ty, knitMid);
        SetPx(buf, tx, ty + 1, knitDark);
        SetPx(buf, tx + 1, ty + wave, knitBright);
        SetPx(buf, tx + 1, ty + 1 + wave, knitMid);
        SetPx(buf, tx + 2, ty + wave, stripe);
        SetPx(buf, tx + 2, ty + 1 + wave, knitMid);
        SetPx(buf, tx + 3, ty + 1 + wave, knitBright);
        SetPx(buf, tx + 4, ty + 1 + wave, stripe);
    }

    private static bool IsSantaCrimson(uint px)
    {
        byte a = (byte)(px >> 24);
        if (a < 128)
        {
            return false;
        }

        byte r = (byte)((px >> 16) & 0xFF);
        byte g = (byte)((px >> 8) & 0xFF);
        byte b = (byte)(px & 0xFF);
        return r > g + 45 && r > b + 45 && g < 110;
    }

    private static uint RecolorCrimsonToSleepyBlue(uint px)
    {
        byte a = (byte)(px >> 24);
        byte r = (byte)((px >> 16) & 0xFF);
        float lum = r / 255f;
        byte nr = (byte)Math.Clamp((int)Math.Round(34 + lum * 78), 0, 255);
        byte ng = (byte)Math.Clamp((int)Math.Round(52 + lum * 102), 0, 255);
        byte nb = (byte)Math.Clamp((int)Math.Round(110 + lum * 145), 0, 255);
        return Rgba(nr, ng, nb, a);
    }

    private static uint Rgba(byte r, byte g, byte b, byte a = 255)
    {
        if (a == 255)
        {
            return ((uint)a << 24) | ((uint)r << 16) | ((uint)g << 8) | b;
        }

        byte pr = (byte)((r * a + 127) / 255);
        byte pg = (byte)((g * a + 127) / 255);
        byte pb = (byte)((b * a + 127) / 255);
        return ((uint)a << 24) | ((uint)pr << 16) | ((uint)pg << 8) | pb;
    }

    private static void SetPx(uint[] buf, int x, int y, uint col)
    {
        if (x < 0 || x >= SrcW || y < 0 || y >= SrcH)
        {
            return;
        }

        buf[y * SrcW + x] = col;
    }

    private static void BlendPx(uint[] buf, int x, int y, byte r, byte g, byte b, byte a)
    {
        if (x < 0 || x >= SrcW || y < 0 || y >= SrcH)
        {
            return;
        }

        uint dst = buf[y * SrcW + x];
        int da = (int)(dst >> 24);
        if (da == 0)
        {
            buf[y * SrcW + x] = Rgba(r, g, b, a);
            return;
        }

        int dr = (int)((dst >> 16) & 0xFF);
        int dg = (int)((dst >> 8) & 0xFF);
        int db = (int)(dst & 0xFF);
        int inv = 255 - a;
        int nr = Math.Min(255, (r * a + dr * inv) / 255);
        int ng = Math.Min(255, (g * a + dg * inv) / 255);
        int nb = Math.Min(255, (b * a + db * inv) / 255);
        int na = Math.Min(255, a + (da * inv) / 255);
        buf[y * SrcW + x] = ((uint)na << 24) | ((uint)nr << 16) | ((uint)ng << 8) | (uint)nb;
    }
}
