using Vortice;
using Vortice.DCommon;
using Vortice.Direct2D1;
using Vortice.DXGI;
using Vortice.Mathematics;
using WinPenguins.Assets;
using WinPenguins.Engine;

namespace WinPenguins.Platform;

public sealed unsafe class GpuSpriteAtlas : IDisposable
{
    public const int FramePadding = 1;

    private sealed record CrewAtlasMeta(
        AnimationSpec Spec,
        int TextureFrameWidth,
        int TextureFrameHeight,
        float HeadroomFraction);

    private readonly Dictionary<PenguinAnimationId, ID2D1Bitmap1> _bitmaps = [];
    private readonly Dictionary<PenguinAnimationId, (int Width, int Height)> _textureFrameSizes = [];
    private readonly Dictionary<(PenguinSubType SubType, PenguinAnimationId Animation), ID2D1Bitmap1> _crewBitmaps = [];
    private readonly Dictionary<(PenguinSubType SubType, PenguinAnimationId Animation), CrewAtlasMeta> _crewMeta = [];
    private readonly IReadOnlyDictionary<PenguinAnimationId, AnimationSpec> _specs;

    public GpuSpriteAtlas(ID2D1DeviceContext d2dContext, SpriteCatalog catalog)
    {
        _specs = catalog.GetSpecsMap();
        var props = new BitmapProperties1(
            new PixelFormat(Format.B8G8R8A8_UNorm, Vortice.DCommon.AlphaMode.Premultiplied),
            96f,
            96f);

        foreach ((PenguinAnimationId id, SpriteSheet sheet) in catalog.Sheets)
        {
            _textureFrameSizes[id] = (sheet.TextureFrameWidth, sheet.TextureFrameHeight);
            _bitmaps[id] = UploadPaddedSheet(d2dContext, sheet, props);
        }

        foreach (((PenguinSubType subType, PenguinAnimationId anim) key, BakedCrewSheet baked) in catalog.CrewSheets)
        {
            _crewBitmaps[key] = UploadPaddedSheet(d2dContext, baked.Sheet, props);
            _crewMeta[key] = new CrewAtlasMeta(
                baked.Sheet.Spec,
                baked.Sheet.TextureFrameWidth,
                baked.Sheet.TextureFrameHeight,
                baked.HeadroomFraction);
        }
    }

    private static ID2D1Bitmap1 UploadPaddedSheet(ID2D1DeviceContext d2dContext, SpriteSheet sheet, BitmapProperties1 props)
    {
        uint[] padded = BuildPaddedAtlasPixels(sheet, out int paddedW, out int paddedH);
        fixed (uint* ptr = padded)
        {
            return d2dContext.CreateBitmap(
                new SizeI(paddedW, paddedH),
                (IntPtr)ptr,
                (uint)(paddedW * sizeof(uint)),
                props);
        }
    }

    public bool TryGetCrewFrame(
        PenguinSubType subType,
        PenguinAnimationId animation,
        int directionRow,
        int frameIndex,
        out ID2D1Bitmap1? bitmap,
        out RawRectF sourceRect,
        out int textureFrameWidth,
        out int textureFrameHeight,
        out float headroomFraction)
    {
        if (!_crewBitmaps.TryGetValue((subType, animation), out ID2D1Bitmap1? crewBmp) ||
            !_crewMeta.TryGetValue((subType, animation), out CrewAtlasMeta? meta))
        {
            bitmap = null;
            sourceRect = default;
            textureFrameWidth = 0;
            textureFrameHeight = 0;
            headroomFraction = 0f;
            return false;
        }

        int dir = meta.Spec.DirectionCount > 1 ? Math.Clamp(directionRow, 0, meta.Spec.DirectionCount - 1) : 0;
        int frm = Math.Clamp(frameIndex, 0, meta.Spec.FrameCount - 1);
        int cellW = meta.TextureFrameWidth + FramePadding * 2;
        int cellH = meta.TextureFrameHeight + FramePadding * 2;
        float srcX = frm * cellW + FramePadding;
        float srcY = dir * cellH + FramePadding;

        bitmap = crewBmp;
        sourceRect = new RawRectF(srcX, srcY, srcX + meta.TextureFrameWidth, srcY + meta.TextureFrameHeight);
        textureFrameWidth = meta.TextureFrameWidth;
        textureFrameHeight = meta.TextureFrameHeight;
        headroomFraction = meta.HeadroomFraction;
        return true;
    }

    public ID2D1Bitmap1 GetSheetBitmap(PenguinAnimationId id) => _bitmaps[id];

    public AnimationSpec GetSpec(PenguinAnimationId id) =>
        _specs.TryGetValue(id, out AnimationSpec? spec) ? spec : AnimationCatalogSpecs.Get(id);

    public (int Width, int Height) GetTextureFrameSize(PenguinAnimationId id)
    {
        if (_textureFrameSizes.TryGetValue(id, out (int Width, int Height) size))
        {
            return size;
        }

        AnimationSpec spec = GetSpec(id);
        return (spec.BaseWidth, spec.BaseHeight);
    }

    public RawRectF GetFrameSourceRect(PenguinAnimationId id, int directionRow, int frameIndex)
    {
        AnimationSpec spec = GetSpec(id);
        (int fw, int fh) = GetTextureFrameSize(id);
        int dir = spec.DirectionCount > 1 ? Math.Clamp(directionRow, 0, spec.DirectionCount - 1) : 0;
        int frm = Math.Clamp(frameIndex, 0, spec.FrameCount - 1);
        int cellW = fw + FramePadding * 2;
        int cellH = fh + FramePadding * 2;
        float srcX = frm * cellW + FramePadding;
        float srcY = dir * cellH + FramePadding;
        return new RawRectF(srcX, srcY, srcX + fw, srcY + fh);
    }

    /// <summary>
    /// Surrounds every sprite frame with a 1px transparent gutter so GPU sampling
    /// never bleeds adjacent frames or direction rows during fractional positioning or scaling.
    /// </summary>
    internal static uint[] BuildPaddedAtlasPixels(SpriteSheet sheet, out int paddedWidth, out int paddedHeight)
    {
        int frames = sheet.Spec.FrameCount;
        int dirs = sheet.Spec.DirectionCount;
        int fw = sheet.TextureFrameWidth;
        int fh = sheet.TextureFrameHeight;
        int cellW = fw + FramePadding * 2;
        int cellH = fh + FramePadding * 2;

        paddedWidth = frames * cellW;
        paddedHeight = dirs * cellH;
        var padded = new uint[paddedWidth * paddedHeight];

        for (int d = 0; d < dirs; d++)
        {
            for (int f = 0; f < frames; f++)
            {
                int dstBaseX = f * cellW + FramePadding;
                int dstBaseY = d * cellH + FramePadding;
                int srcBaseX = f * fw;
                int srcBaseY = d * fh;

                for (int y = 0; y < fh; y++)
                {
                    int srcOffset = (srcBaseY + y) * sheet.SheetWidth + srcBaseX;
                    int dstOffset = (dstBaseY + y) * paddedWidth + dstBaseX;
                    Array.Copy(sheet.SheetPixels, srcOffset, padded, dstOffset, fw);
                }
            }
        }

        return padded;
    }

    public void Dispose()
    {
        foreach (ID2D1Bitmap1 bmp in _bitmaps.Values)
        {
            bmp.Dispose();
        }

        foreach (ID2D1Bitmap1 bmp in _crewBitmaps.Values)
        {
            bmp.Dispose();
        }

        _bitmaps.Clear();
        _crewBitmaps.Clear();
        _crewMeta.Clear();
    }
}
