using System.Drawing;
using WinPenguins.Assets;
using WinPenguins.Config;
using WinPenguins.Engine;
using WinPenguins.Platform;
using WinPenguins.UI;
using Xunit;

namespace WinPenguins.Tests;

[Collection("SequentialUiTests")]
public sealed class VisualAndMenuTests
{
    private static Penguin CreateTestPenguin(
        CollisionWorld world,
        SpriteCatalog catalog,
        PenguinSubType subType,
        PenguinAnimationId anim,
        FacingDirection dir,
        int x,
        int y,
        PenguinEmote emote = PenguinEmote.None)
    {
        var p = new Penguin(
            x,
            y,
            velocityX: 0,
            velocityY: 0,
            scale: 1.0,
            speedMultiplier: 1.0,
            specs: catalog.GetSpecsMap());
        p.SetAnimation(anim, dir);
        p.SetSubType(subType, world);
        if (emote != PenguinEmote.None)
        {
            p.TriggerEmote(emote, 2.0);
        }
        return p;
    }

    private static List<Point> DiffPixels(byte[] baselineBgra, byte[] candidateBgra, int width, int height)
    {
        var diffs = new List<Point>();
        for (int y = 0; y < height; y++)
        {
            for (int x = 0; x < width; x++)
            {
                int idx = (y * width + x) * 4;
                int db = Math.Abs(baselineBgra[idx] - candidateBgra[idx]);
                int dg = Math.Abs(baselineBgra[idx + 1] - candidateBgra[idx + 1]);
                int dr = Math.Abs(baselineBgra[idx + 2] - candidateBgra[idx + 2]);
                int da = Math.Abs(baselineBgra[idx + 3] - candidateBgra[idx + 3]);
                if (db + dg + dr + da > 24)
                {
                    diffs.Add(new Point(x, y));
                }
            }
        }
        return diffs;
    }

    private static int CountOpaquePixels(byte[] bgra, int width, Rectangle roi)
    {
        int count = 0;
        for (int y = roi.Top; y < roi.Bottom; y++)
        {
            for (int x = roi.Left; x < roi.Right; x++)
            {
                if (bgra[(y * width + x) * 4 + 3] > 20)
                {
                    count++;
                }
            }
        }
        return count;
    }

    [Theory]
    [InlineData(FacingDirection.Right)] // Climbing right wall -> head on LEFT (x < 12)
    [InlineData(FacingDirection.Left)]  // Climbing left wall -> head on RIGHT (x > 20)
    public void D2DVisual_ClimbingChefAndKingAccessoriesFollowHeadNotTopBack(FacingDirection climbDir)
    {
        const int canvasW = 64;
        const int canvasH = 64;
        const int px = 16;
        const int py = 16;

        SpriteCatalog catalog = SpriteCatalog.LoadDefault(1.0);
        using var host = new OverlayHost(new AppSettings { PrimaryMonitorOnly = true }, catalog);
        host.SetVisible(false);
        var world = new CollisionWorld([new Rectangle(0, 0, canvasW, canvasH)]);

        Penguin normalClimber = CreateTestPenguin(world, catalog, PenguinSubType.Normal, PenguinAnimationId.Climber, climbDir, px, py);
        Penguin chefClimber = CreateTestPenguin(world, catalog, PenguinSubType.Chef, PenguinAnimationId.Climber, climbDir, px, py);
        Penguin kingClimber = CreateTestPenguin(world, catalog, PenguinSubType.King, PenguinAnimationId.Climber, climbDir, px, py);

        byte[] normalPx = host.CaptureTestSceneBgra(canvasW, canvasH, [normalClimber]);
        byte[] chefPx = host.CaptureTestSceneBgra(canvasW, canvasH, [chefClimber]);
        byte[] kingPx = host.CaptureTestSceneBgra(canvasW, canvasH, [kingClimber]);

        foreach ((string role, byte[] rolePx) in new[] { ("Chef", chefPx), ("King", kingPx) })
        {
            List<Point> hatDiffs = DiffPixels(normalPx, rolePx, canvasW, canvasH);
            Assert.True(hatDiffs.Count >= 12, $"{role} climbing {climbDir} should draw visible accessory pixels (found {hatDiffs.Count}).");

            double avgX = hatDiffs.Average(pt => pt.X);
            double localCenterX = avgX - px;

            if (climbDir == FacingDirection.Right)
            {
                Assert.True(localCenterX < 10.0, $"{role} climbing RIGHT wall must draw hat on LEFT head side (localCenterX={localCenterX:F1} >= 10).");
            }
            else
            {
                Assert.True(localCenterX > 22.0, $"{role} climbing LEFT wall must draw hat on RIGHT head side (localCenterX={localCenterX:F1} <= 22).");
            }
        }
    }

    [Fact]
    public void D2DVisual_RendersCrewScaleToysSnowAndEmotesWithExpectedPixelRegions()
    {
        const int width = 360;
        const int height = 120;

        SpriteCatalog catalog = SpriteCatalog.LoadDefault(1.0);
        using var host = new OverlayHost(new AppSettings { PrimaryMonitorOnly = true }, catalog);
        host.SetVisible(false);
        var world = new CollisionWorld([new Rectangle(0, 0, width, height)]);

        // Adult Normal walker at x=20 vs Baby Pingu at x=90 (75% size -> smaller rendered bounding box)
        Penguin adult = CreateTestPenguin(world, catalog, PenguinSubType.Normal, PenguinAnimationId.Walker, FacingDirection.Right, 20, 60, PenguinEmote.Heart);
        Penguin baby = CreateTestPenguin(world, catalog, PenguinSubType.Baby, PenguinAnimationId.Walker, FacingDirection.Right, 90, 60);
        Penguin sleepy = CreateTestPenguin(world, catalog, PenguinSubType.Sleepy, PenguinAnimationId.Walker, FacingDirection.Left, 150, 60, PenguinEmote.Sleep);
        Penguin jet = CreateTestPenguin(world, catalog, PenguinSubType.Jetpack, PenguinAnimationId.Walker, FacingDirection.Right, 210, 60);
        jet.JetBoostSeconds = 0.8;

        var toys = new ToySystem();
        toys.SpawnToy(ToyKind.Fish, 270, 70, 1.0);
        toys.SpawnToy(ToyKind.Trampoline, 305, 80, 1.0);
        toys.SpawnToy(ToyKind.PortalA, 270, 20, 1.0);
        toys.SpawnToy(ToyKind.PortalB, 315, 20, 1.0);

        byte[] frame = host.CaptureTestSceneBgra(width, height, [adult, baby, sleepy, jet], 255, toys.Toys);

        // Verify Heart emote rendered non-transparent pixels directly above adult (y: 44..60)
        int heartPixels = CountOpaquePixels(frame, width, new Rectangle(24, 44, 24, 16));
        Assert.True(heartPixels >= 8, $"Expected visible Heart emote pixels above adult, found {heartPixels}.");

        // Verify Sleep Zzz emote rendered above sleepy (x: 154..180, y: 44..60)
        int sleepPixels = CountOpaquePixels(frame, width, new Rectangle(154, 44, 26, 16));
        Assert.True(sleepPixels >= 6, $"Expected visible Sleep emote pixels above sleepyhead, found {sleepPixels}.");

        // Verify Baby occupies fewer total pixels than Adult
        int adultPixels = CountOpaquePixels(frame, width, new Rectangle(18, 58, 36, 36));
        int babyPixels = CountOpaquePixels(frame, width, new Rectangle(88, 58, 36, 36));
        Assert.True(adultPixels > 150 && babyPixels > 80 && babyPixels < adultPixels,
            $"Expected Baby pixel area ({babyPixels}) < Adult pixel area ({adultPixels}).");

        // Verify every spawned Toy painted pixels in its bounding box
        foreach (DesktopToy toy in toys.Toys)
        {
            Rectangle clipped = Rectangle.Intersect(toy.Bounds, new Rectangle(0, 0, width, height));
            int toyPixels = CountOpaquePixels(frame, width, clipped);
            Assert.True(toyPixels >= 20, $"Toy {toy.Kind} should render >= 20 opaque pixels in {clipped}, found {toyPixels}.");
        }
    }

    [Fact]
    public void D2DVisual_RendersNewPersonalityEmotesAngryCuriousAndSparkle()
    {
        const int width = 240;
        const int height = 100;

        SpriteCatalog catalog = SpriteCatalog.LoadDefault(1.0);
        using var host = new OverlayHost(new AppSettings { PrimaryMonitorOnly = true }, catalog);
        host.SetVisible(false);
        var world = new CollisionWorld([new Rectangle(0, 0, width, height)]);

        Penguin angry = CreateTestPenguin(world, catalog, PenguinSubType.Normal, PenguinAnimationId.Walker, FacingDirection.Right, 20, 50, PenguinEmote.Angry);
        Penguin curious = CreateTestPenguin(world, catalog, PenguinSubType.Normal, PenguinAnimationId.Walker, FacingDirection.Right, 96, 50, PenguinEmote.Curious);
        Penguin sparkle = CreateTestPenguin(world, catalog, PenguinSubType.Normal, PenguinAnimationId.Walker, FacingDirection.Right, 172, 50, PenguinEmote.Sparkle);

        byte[] frame = host.CaptureTestSceneBgra(width, height, [angry, curious, sparkle], 255);

        int angryPixels = CountOpaquePixels(frame, width, new Rectangle(24, 32, 24, 18));
        int curiousPixels = CountOpaquePixels(frame, width, new Rectangle(100, 32, 24, 18));
        int sparklePixels = CountOpaquePixels(frame, width, new Rectangle(176, 32, 24, 18));

        Assert.True(angryPixels >= 8, $"Expected visible Angry emote pixels above penguin, found {angryPixels}.");
        Assert.True(curiousPixels >= 8, $"Expected visible Curious emote pixels above penguin, found {curiousPixels}.");
        Assert.True(sparklePixels >= 8, $"Expected visible Sparkle emote pixels above penguin, found {sparklePixels}.");
    }

    [Theory]
    [InlineData("Classic")]
    [InlineData("SmoothHD")]
    public void D2DVisual_BakedCrewWalkersRenderDistinctFrameLockedPixelArtInClassicAndSmoothHd(string themeName)
    {
        const int canvasW = 64;
        const int canvasH = 64;
        const int px = 16;
        const int py = 20;

        SpriteCatalog catalog = SpriteCatalog.LoadTheme(themeName, 1.0);
        Assert.True(catalog.CrewSheets.Count >= 6, $"Expected >= 6 baked Crew sprite sheets for {themeName}.");

        using var host = new OverlayHost(new AppSettings { PrimaryMonitorOnly = true, ThemeName = themeName }, catalog);
        host.SetVisible(false);
        var world = new CollisionWorld([new Rectangle(0, 0, canvasW, canvasH)]);

        static Penguin MakeWalkerAtFrame(CollisionWorld w, SpriteCatalog c, PenguinSubType subType, int targetFrame)
        {
            Penguin p = CreateTestPenguin(w, c, subType, PenguinAnimationId.Walker, FacingDirection.Left, px, py);
            p.VelocityX = -1;
            for (int i = 0; i < targetFrame; i++)
            {
                _ = p.Advance(w, stepX: 0, stepY: 0, advanceFrame: true, force: true, out _);
            }
            return p;
        }

        byte[] baseFrame0 = host.CaptureTestSceneBgra(canvasW, canvasH, [MakeWalkerAtFrame(world, catalog, PenguinSubType.Normal, 0)]);
        byte[] baseFrame3 = host.CaptureTestSceneBgra(canvasW, canvasH, [MakeWalkerAtFrame(world, catalog, PenguinSubType.Normal, 3)]);

        foreach (PenguinSubType role in new[] { PenguinSubType.King, PenguinSubType.Chef, PenguinSubType.DJ, PenguinSubType.Sleepy })
        {
            byte[] roleFrame0 = host.CaptureTestSceneBgra(canvasW, canvasH, [MakeWalkerAtFrame(world, catalog, role, 0)]);
            byte[] roleFrame3 = host.CaptureTestSceneBgra(canvasW, canvasH, [MakeWalkerAtFrame(world, catalog, role, 3)]);

            List<Point> diffs0 = DiffPixels(baseFrame0, roleFrame0, canvasW, canvasH);
            List<Point> diffs3 = DiffPixels(baseFrame3, roleFrame3, canvasW, canvasH);
            Assert.True(diffs0.Count >= 18, $"{themeName} {role} frame 0 should render visible baked pixel-art accessory (found {diffs0.Count}).");
            Assert.True(diffs3.Count >= 18, $"{themeName} {role} frame 3 should render visible baked pixel-art accessory (found {diffs3.Count}).");

            // Frame 3's head rises 2px above Frame 0 (headTopY 3 -> 1), so baked pixel-art hats/shades must move upward with the head!
            double avgY0 = diffs0.Average(pt => pt.Y);
            double avgY3 = diffs3.Average(pt => pt.Y);
            Assert.True(avgY3 < avgY0 - 1.2, $"{themeName} {role} accessory must track vertical head bob between frame 0 (avgY={avgY0:F1}) and frame 3 (avgY={avgY3:F1}).");
        }

        // Sleepy climber should also render its baked blue nightcap pixels distinct from normal climber.
        byte[] normalClimb = host.CaptureTestSceneBgra(canvasW, canvasH, [CreateTestPenguin(world, catalog, PenguinSubType.Normal, PenguinAnimationId.Climber, FacingDirection.Left, px, py)]);
        byte[] sleepyClimb = host.CaptureTestSceneBgra(canvasW, canvasH, [CreateTestPenguin(world, catalog, PenguinSubType.Sleepy, PenguinAnimationId.Climber, FacingDirection.Left, px, py)]);
        Assert.True(DiffPixels(normalClimb, sleepyClimb, canvasW, canvasH).Count >= 18, $"{themeName} Sleepy climber should render distinct baked nightcap pixels.");
    }

    [Fact]
    public void D2DVisual_RendersHoverNameplateBadgeWithDirectWriteText()
    {
        const int width = 260;
        const int height = 100;

        SpriteCatalog catalog = SpriteCatalog.LoadDefault(1.0);
        using var host = new OverlayHost(new AppSettings { PrimaryMonitorOnly = true }, catalog);
        host.SetVisible(false);
        var world = new CollisionWorld([new Rectangle(0, 0, width, height)]);

        Penguin mochi = CreateTestPenguin(world, catalog, PenguinSubType.Normal, PenguinAnimationId.Walker, FacingDirection.Right, 114, 58);
        var centeredBadge = new HoverBadge(130, 50, "Mochi · Grumpy", -35f, 255);
        byte[] frame = host.CaptureTestSceneBgra(width, height, [mochi], 255, hoverBadge: centeredBadge);

        int pillPixels = CountOpaquePixels(frame, width, new Rectangle(50, 20, 160, 32));
        Assert.True(pillPixels >= 400, $"Expected visible rounded hover nameplate pill pixels above penguin, found {pillPixels}.");

        // Badge anchored near top-left edge must clamp cleanly inside monitor bounds without throwing or clipping away.
        var cornerBadge = new HoverBadge(8, 10, "Captain Frost · Curious", 40f, 255);
        byte[] cornerFrame = host.CaptureTestSceneBgra(width, height, [mochi], 255, hoverBadge: cornerBadge);
        int clampedPixels = CountOpaquePixels(cornerFrame, width, new Rectangle(4, 4, 220, 32));
        Assert.True(clampedPixels >= 400, $"Expected clamped hover nameplate pill near top-left corner, found {clampedPixels}.");
    }

    [Fact]
    public void OverlayContextMenus_AllItemsValidAndChangeRoleCoversEveryCrewSubType()
    {
        StaRunner.Run(() =>
        {
            var world = new CollisionWorld([new Rectangle(0, 0, 1920, 1080)]);
            var sim = new PenguinSimulation(world, 1.0, new Random(7));
            sim.EnsureCount(2);
            Penguin target = sim.Penguins[0];
            int redrawCalls = 0;
            int optionsCalls = 0;

            using ContextMenuStrip penguinMenu = TrayApplicationContext.BuildOverlayPenguinMenu(
                target,
                200,
                200,
                1.0,
                sim,
                world,
                () => redrawCalls++,
                () => optionsCalls++);

            Assert.True(penguinMenu.Items.Count >= 6);
            foreach (ToolStripItem item in penguinMenu.Items)
            {
                if (item is ToolStripSeparator)
                {
                    continue;
                }

                Assert.False(string.IsNullOrWhiteSpace(item.Text));
            }

            ToolStripMenuItem? roleRoot = penguinMenu.Items
                .OfType<ToolStripMenuItem>()
                .FirstOrDefault(i => string.Equals(i.Text, "Change Role", StringComparison.Ordinal));
            Assert.NotNull(roleRoot);

            // Every defined PenguinSubType except Unspecified must be selectable from the right-click menu.
            var expectedRoles = Enum.GetValues<PenguinSubType>()
                .Where(r => r != PenguinSubType.Unspecified)
                .ToArray();
            Assert.Equal(expectedRoles.Length, roleRoot.DropDownItems.Count);

            foreach (ToolStripMenuItem roleItem in roleRoot.DropDownItems.OfType<ToolStripMenuItem>())
            {
                Assert.False(string.IsNullOrWhiteSpace(roleItem.Text));
                roleItem.PerformClick();
            }

            Assert.Equal(PenguinSubType.Santa, target.SubType);
            Assert.Equal(expectedRoles.Length, redrawCalls);

            // Verify disabled character header and Change Personality submenu covering every temperament + reroll.
            ToolStripMenuItem headerItem = Assert.IsType<ToolStripMenuItem>(penguinMenu.Items[0]);
            Assert.False(headerItem.Enabled);
            Assert.Contains(target.Personality.Name, headerItem.Text, StringComparison.Ordinal);

            ToolStripMenuItem? personalityRoot = penguinMenu.Items
                .OfType<ToolStripMenuItem>()
                .FirstOrDefault(i => string.Equals(i.Text, "Change Personality", StringComparison.Ordinal));
            Assert.NotNull(personalityRoot);
            Assert.IsType<FluentMenuRenderer>(personalityRoot.DropDown.Renderer);

            PenguinTemperament[] expectedTemperaments = Enum.GetValues<PenguinTemperament>();
            ToolStripMenuItem[] personalityItems = personalityRoot.DropDownItems.OfType<ToolStripMenuItem>().ToArray();
            Assert.Equal(expectedTemperaments.Length + 1, personalityItems.Length);

            personalityItems.First(i => string.Equals(i.Text, "Grumpy", StringComparison.Ordinal)).PerformClick();
            Assert.Equal(PenguinTemperament.Grumpy, target.Personality.Temperament);

            int beforeRerollId = target.Personality.CharacterId;
            personalityItems.First(i => string.Equals(i.Text, "Randomize Character", StringComparison.Ordinal)).PerformClick();
            Assert.NotEqual(beforeRerollId, target.Personality.CharacterId);

            // Exercise Feed Fish, Drop Trampoline, Options, Explode, and Toy menu too.
            penguinMenu.Items.OfType<ToolStripMenuItem>().First(i => string.Equals(i.Text, "Feed Fish Here", StringComparison.Ordinal)).PerformClick();
            penguinMenu.Items.OfType<ToolStripMenuItem>().First(i => string.Equals(i.Text, "Options...", StringComparison.Ordinal)).PerformClick();
            Assert.Contains(sim.Toys.Toys, t => t.Kind == ToyKind.Fish);
            Assert.Equal(1, optionsCalls);

            DesktopToy fish = sim.Toys.Toys.First(t => t.Kind == ToyKind.Fish);
            using ContextMenuStrip toyMenu = TrayApplicationContext.BuildOverlayToyMenu(fish, sim, () => redrawCalls++);
            Assert.IsType<FluentMenuRenderer>(penguinMenu.Renderer);
            Assert.IsType<FluentMenuRenderer>(roleRoot.DropDown.Renderer);
            Assert.IsType<FluentMenuRenderer>(toyMenu.Renderer);
            Assert.True(penguinMenu.ShowCheckMargin);
            Assert.False(penguinMenu.ShowImageMargin);
            Assert.False(((ToolStripDropDownMenu)roleRoot.DropDown).ShowCheckMargin);

            var darkRenderer = Assert.IsType<FluentMenuRenderer>(toyMenu.Renderer);
            FluentUi.RefreshContextMenuTheme(toyMenu, darkRenderer, FluentPalette.CreateForTheme(isDark: true));
            Assert.True(darkRenderer.Palette.IsDark);
            FluentUi.RefreshContextMenuTheme(toyMenu, darkRenderer, FluentPalette.CreateForTheme(isDark: false));
            Assert.False(darkRenderer.Palette.IsDark);

            toyMenu.Items.OfType<ToolStripMenuItem>().First(i => string.Equals(i.Text, "Remove This Toy", StringComparison.Ordinal)).PerformClick();
            Assert.Empty(sim.Toys.Toys);
        });
    }

    [Fact]
    public void OptionsForm_WrappingFlowCardsStayCompactWithoutVerticalBloat()
    {
        StaRunner.Run(() =>
        {
            using var sound = new SoundPlayerService();
            using var form = OptionsForm.CreateWithThemeForTest(
                isDark: true,
                SystemIcons.Application,
                new AppSettings(),
                sound,
                _ => { },
                _ => { });

            form.StartPosition = FormStartPosition.Manual;
            form.Location = new Point(-32000, -32000);
            form.Show();
            Application.DoEvents();

            static IEnumerable<WrappingFlowPanel> FindFlowPanels(Control root)
            {
                foreach (Control child in root.Controls)
                {
                    if (child is WrappingFlowPanel flow)
                    {
                        yield return flow;
                    }

                    foreach (WrappingFlowPanel nested in FindFlowPanels(child))
                    {
                        yield return nested;
                    }
                }
            }

            for (int page = 0; page < form.PageCount; page++)
            {
                form.SelectPage(page);
                Application.DoEvents();
                foreach (WrappingFlowPanel flow in FindFlowPanels(form))
                {
                    if (!flow.Visible)
                    {
                        continue;
                    }

                    // At 920px default width, each single-strip button/chip panel must not reserve vertical dead space.
                    int maxBottom = flow.Controls.Cast<Control>().Max(c => c.Bottom);
                    Assert.True(
                        flow.Height <= maxBottom + 16,
                        $"WrappingFlowPanel bloated to Height={flow.Height} while children end at Y={maxBottom} on page {page}.");
                    if (flow.Parent?.Parent is FluentCard card)
                    {
                        Assert.True(
                            card.Height <= maxBottom + 40,
                            $"FluentCard bloated to Height={card.Height} around WrappingFlowPanel children ending at Y={maxBottom} on page {page}.");
                    }
                }
            }

            form.Close();
        });
    }

    [Fact]
    public void OptionsForm_ColonyRosterTabDisplaysAndEditsLivePenguins()
    {
        StaRunner.Run(() =>
        {
            var world = new CollisionWorld([new Rectangle(0, 0, 1920, 1080)]);
            var sim = new PenguinSimulation(world, 1.0, new Random(19));
            sim.EnsureCount(3);
            Penguin first = sim.Penguins[0];

            var rosterHost = new ColonyRosterHost(
                () => sim.Penguins,
                (p, name) => p.SetPersonality(p.Personality.WithCustomName(name), resetMood: false),
                (p, role) => p.SetSubType(role, world),
                (p, temp) => p.SetPersonality(p.Personality.WithTemperament(temp), resetMood: true),
                p => sim.RerollPersonality(p));

            using var sound = new SoundPlayerService();
            using var form = OptionsForm.CreateWithThemeForTest(
                isDark: true,
                SystemIcons.Application,
                new AppSettings { PenguinCount = 3 },
                sound,
                _ => { },
                _ => { },
                rosterHost,
                initialPageIndex: 1);

            form.StartPosition = FormStartPosition.Manual;
            form.Location = new Point(-32000, -32000);
            form.Show();
            Application.DoEvents();

            static IEnumerable<Control> Walk(Control root)
            {
                foreach (Control child in root.Controls)
                {
                    yield return child;
                    foreach (Control nested in Walk(child))
                    {
                        yield return nested;
                    }
                }
            }

            ListBox rosterList = Walk(form).OfType<ListBox>().Single();
            Assert.Equal(3, rosterList.Items.Count);
            Assert.Same(first, rosterList.SelectedItem);

            TextBox nameBox = Walk(form).OfType<TextBox>().First(t => string.Equals(t.AccessibleName, "Selected Penguin Name", StringComparison.Ordinal));
            FluentButton saveNameBtn = Walk(form).OfType<FluentButton>().First(b => string.Equals(b.Text, "Save Name", StringComparison.Ordinal));
            FluentButton resetNameBtn = Walk(form).OfType<FluentButton>().First(b => string.Equals(b.Text, "Reset Name", StringComparison.Ordinal));

            nameBox.Text = "Captain Mocha";
            saveNameBtn.PerformClick();
            Assert.Equal("Captain Mocha", first.Personality.Name);
            Assert.True(first.Personality.HasCustomName);

            resetNameBtn.PerformClick();
            Assert.False(first.Personality.HasCustomName);
            Assert.Equal(first.Personality.DefaultName, first.Personality.Name);

            // Also verify Rename Penguin... appears and triggers callback in right-click menu.
            Penguin? renamedTarget = null;
            using ContextMenuStrip menu = TrayApplicationContext.BuildOverlayPenguinMenu(
                first,
                150,
                150,
                1.0,
                sim,
                world,
                () => { },
                () => { },
                null,
                p => renamedTarget = p);
            ToolStripMenuItem renameItem = menu.Items.OfType<ToolStripMenuItem>()
                .First(i => string.Equals(i.Text, "Rename Penguin...", StringComparison.Ordinal));
            renameItem.PerformClick();
            Assert.Same(first, renamedTarget);

            form.Close();
        });
    }
}
