using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.Runtime.InteropServices;
using Microsoft.Win32;
using WinPenguins.Assets;
using WinPenguins.Config;
using WinPenguins.Engine;
using WinPenguins.Platform;

namespace WinPenguins.UI;

public enum PenguinQuickAction
{
    SpawnFish,
    SpawnTrampoline,
    SpawnPortals,
    ClearToys,
    Scatter
}

public sealed class ColonyRosterHost(
    Func<IReadOnlyList<Penguin>> getPenguins,
    Action<Penguin, string?> renamePenguin,
    Action<Penguin, PenguinSubType> changeRole,
    Action<Penguin, PenguinTemperament> changeTemperament,
    Action<Penguin> randomizePenguin)
{
    public IReadOnlyList<Penguin> GetPenguins() => getPenguins();
    public void RenamePenguin(Penguin penguin, string? customName) => renamePenguin(penguin, customName);
    public void ChangeRole(Penguin penguin, PenguinSubType role) => changeRole(penguin, role);
    public void ChangeTemperament(Penguin penguin, PenguinTemperament temperament) => changeTemperament(penguin, temperament);
    public void RandomizePenguin(Penguin penguin) => randomizePenguin(penguin);
}

public sealed class OptionsForm : Form
{
    private readonly AppSettings _original;
    private readonly Action<AppSettings> _applyCallback;
    private readonly Action<PenguinQuickAction>? _quickActionCallback;
    private readonly ColonyRosterHost? _colonyRoster;
    private readonly SoundPlayerService _soundPlayer;
    private readonly FluentPalette _palette;
    private readonly System.Windows.Forms.Timer _previewTimer;
    private readonly System.Windows.Forms.Timer _liveApplyTimer;
    private readonly List<Bitmap> _previewFrames = [];
    private readonly List<Control> _windowBgControls = [];
    private readonly List<Control> _sidebarBgControls = [];
    private readonly List<Control> _cardBgControls = [];
    private readonly List<Control> _dividerControls = [];
    private readonly List<Label> _primaryLabels = [];
    private readonly List<Label> _secondaryLabels = [];
    private readonly List<Label> _accentLabels = [];
    private readonly List<FluentComboBox> _styledCombos = [];
    private readonly FluentBufferedPanel _contentHost;
    private int _activePageIndex;
    private int _previewFrameIndex;
    private string _previewThemeName = "Classic";
    private bool _loadingSettings;
    private bool _suppressThemeEvents;
    private readonly List<Control> _layoutSuspendStack = [];

    private static readonly Font s_baseFont = new("Segoe UI", 9.5f);
    private static readonly Font s_titleFont = new("Segoe UI Semibold", 15f);
    private static readonly Font s_sectionFont = new("Segoe UI Semibold", 9.75f);
    private static readonly Font s_rowTitleFont = new("Segoe UI Semibold", 9.5f);
    private static readonly Font s_rowDescFont = new("Segoe UI", 8.5f);
    private static readonly Font s_brandTitleFont = new("Segoe UI Semibold", 11f);
    private static readonly Font s_badgeFont = new("Segoe UI Semibold", 9.5f);

    private readonly Font _baseFont = s_baseFont;
    private readonly Font _titleFont = s_titleFont;
    private readonly Font _sectionFont = s_sectionFont;
    private readonly Font _rowTitleFont = s_rowTitleFont;
    private readonly Font _rowDescFont = s_rowDescFont;
    private readonly Font _brandTitleFont = s_brandTitleFont;
    private readonly Font _badgeFont = s_badgeFont;
    private readonly Bitmap _brandBitmap;

    private readonly List<(FluentNavButton Button, Panel Page)> _pages = [];

    // Page 1: Penguins & Motion
    private readonly FluentSlider _countSlider;
    private readonly Label _countValueLabel;
    private readonly FluentSlider _speedSlider;
    private readonly Label _speedValueLabel;
    private readonly FluentSlider _alphaSlider;
    private readonly Label _alphaValueLabel;
    private readonly FluentSlider _santaSlider;
    private readonly Label _santaValueLabel;
    private readonly FluentSlider _crewSlider;
    private readonly Label _crewValueLabel;
    private readonly FluentChipButton _babyChip;
    private readonly FluentChipButton _kingChip;
    private readonly FluentChipButton _chefChip;
    private readonly FluentChipButton _djChip;
    private readonly FluentChipButton _jetpackChip;
    private readonly FluentChipButton _sleepyChip;
    private readonly FluentToggleSwitch _personalitiesToggle;
    private readonly FluentToggleSwitch _hoverNameTagsToggle;
    private readonly FluentToggleSwitch _idlePausesToggle;
    private readonly FluentToggleSwitch _parachutesToggle;
    private readonly FluentToggleSwitch _neverSplatToggle;
    private readonly FluentSlider _splatSlider;
    private readonly Label _splatValueLabel;

    // Page 2: Colony Roster
    private const int RosterPageIndex = 1;
    private const int ThemesPageIndex = 5;
    private readonly Label _rosterSummaryLabel;
    private readonly ListBox _rosterList;
    private readonly TextBox _rosterNameBox;
    private readonly FluentButton _rosterSaveNameBtn;
    private readonly FluentButton _rosterResetNameBtn;
    private readonly ComboBox _rosterRoleCombo;
    private readonly ComboBox _rosterPersonalityCombo;
    private readonly FluentButton _rosterRandomizeBtn;
    private readonly FluentButton _rosterRefreshBtn;
    private bool _loadingRoster;

    // Page 3: Mouse, Toys & Snow
    private readonly FluentToggleSwitch _interactiveMouseToggle;
    private readonly FluentToggleSwitch _cursorPerchToggle;
    private readonly FluentToggleSwitch _cursorAvoidToggle;
    private readonly FluentToggleSwitch _snowToggle;

    // Page 3: Audio & Ambient
    private readonly FluentToggleSwitch _musicDanceToggle;
    private readonly FluentToggleSwitch _soundEnabledToggle;
    private readonly FluentToggleSwitch _actionSoundsToggle;
    private readonly FluentSlider _volumeSlider;
    private readonly Label _volumeValueLabel;
    private readonly ComboBox _builtInSoundCombo;
    private readonly TextBox _customSoundBox;
    private readonly FluentToggleSwitch _hideFullscreenToggle;
    private readonly FluentToggleSwitch _pauseFocusToggle;
    private readonly FluentToggleSwitch _pauseBatterySaverToggle;
    private readonly FluentToggleSwitch _pauseRecordingToggle;
    private readonly TextBox _recordingProcBox;

    // Page 4: Display & Monitors
    private readonly ComboBox _scaleCombo;
    private readonly ComboBox _layerCombo;
    private readonly ComboBox _fpsCombo;
    private readonly FluentToggleSwitch _primaryOnlyToggle;
    private readonly FluentToggleSwitch _ignoreMaxToggle;
    private readonly FluentToggleSwitch _startupToggle;
    private readonly TextBox _ignoredProcessesBox;

    // Page 5: Themes & Hotkeys
    private readonly ComboBox _themeCombo;
    private readonly PictureBox _previewPictureBox;
    private readonly Label _previewCaptionLabel;
    private readonly FluentToggleSwitch _enableHotkeyToggle;
    private readonly ComboBox _hotkeyCombo;
    private readonly Label _hotkeyStatusLabel;

    private bool _applied;

    public AppSettings ResultingSettings { get; private set; }

    public OptionsForm(
        Icon appIcon,
        AppSettings currentSettings,
        SoundPlayerService soundPlayer,
        Action<AppSettings> applyCallback,
        Action<PenguinQuickAction>? quickActionCallback = null,
        ColonyRosterHost? colonyRoster = null,
        int initialPageIndex = 0)
        : this(appIcon, currentSettings, soundPlayer, applyCallback, quickActionCallback, colonyRoster, initialPageIndex, FluentPalette.DetectCurrent())
    {
    }

    internal static OptionsForm CreateWithThemeForTest(
        bool isDark,
        Icon appIcon,
        AppSettings currentSettings,
        SoundPlayerService soundPlayer,
        Action<AppSettings> applyCallback,
        Action<PenguinQuickAction>? quickActionCallback = null,
        ColonyRosterHost? colonyRoster = null,
        int initialPageIndex = 0) =>
        new(appIcon, currentSettings, soundPlayer, applyCallback, quickActionCallback, colonyRoster, initialPageIndex, FluentPalette.CreateForTheme(isDark));

    private OptionsForm(
        Icon appIcon,
        AppSettings currentSettings,
        SoundPlayerService soundPlayer,
        Action<AppSettings> applyCallback,
        Action<PenguinQuickAction>? quickActionCallback,
        ColonyRosterHost? colonyRoster,
        int initialPageIndex,
        FluentPalette palette)
    {
        ArgumentNullException.ThrowIfNull(appIcon);
        ArgumentNullException.ThrowIfNull(currentSettings);
        ArgumentNullException.ThrowIfNull(soundPlayer);
        ArgumentNullException.ThrowIfNull(applyCallback);

        _original = currentSettings.Clone();
        ResultingSettings = currentSettings.Clone();
        _soundPlayer = soundPlayer;
        _applyCallback = applyCallback;
        _quickActionCallback = quickActionCallback;
        _colonyRoster = colonyRoster;
        _palette = palette;
        _brandBitmap = appIcon.ToBitmap();

        Text = "WinPenguins Options";
        Icon = appIcon;
        FormBorderStyle = FormBorderStyle.Sizable;
        MinimumSize = new Size(800, 540);
        StartPosition = FormStartPosition.CenterScreen;
        Font = _baseFont;
        ClientSize = new Size(920, 700);
        DoubleBuffered = true;
        FluentUi.ApplyWindowChrome(this, _palette);
        SuspendLayout();

        var rootLayout = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            ColumnCount = 1,
            RowCount = 2,
            BackColor = _palette.WindowBg
        };
        rootLayout.SuspendLayout();
        _layoutSuspendStack.Add(rootLayout);
        _windowBgControls.Add(rootLayout);
        rootLayout.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        rootLayout.RowStyles.Add(new RowStyle(SizeType.AutoSize));

        var mainSplit = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            ColumnCount = 2,
            RowCount = 1,
            Margin = new Padding(0)
        };
        _windowBgControls.Add(mainSplit);
        mainSplit.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 224));
        mainSplit.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));

        // Sidebar navigation rail
        var sidebar = new FluentBufferedPanel
        {
            Dock = DockStyle.Fill,
            BackColor = _palette.SidebarBg,
            Padding = new Padding(12, 16, 12, 12)
        };
        _sidebarBgControls.Add(sidebar);
        sidebar.Paint += (_, e) =>
        {
            using var pen = new Pen(_palette.Divider, 1f);
            e.Graphics.DrawLine(pen, sidebar.Width - 1, 0, sidebar.Width - 1, sidebar.Height);
        };

        var sidebarStack = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            ColumnCount = 1,
            RowCount = 3,
            Margin = new Padding(0),
            BackColor = _palette.SidebarBg
        };
        _sidebarBgControls.Add(sidebarStack);
        sidebarStack.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        sidebarStack.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        sidebarStack.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        sidebarStack.RowStyles.Add(new RowStyle(SizeType.AutoSize));

        var brandRow = new TableLayoutPanel
        {
            AutoSize = true,
            Dock = DockStyle.Top,
            ColumnCount = 2,
            Margin = new Padding(0, 0, 0, 18),
            BackColor = _palette.SidebarBg
        };
        _sidebarBgControls.Add(brandRow);
        brandRow.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        brandRow.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));

        var brandIcon = new PictureBox
        {
            Image = _brandBitmap,
            Size = new Size(34, 34),
            SizeMode = PictureBoxSizeMode.Zoom,
            Margin = new Padding(0, 2, 10, 0),
            BackColor = _palette.SidebarBg
        };
        _sidebarBgControls.Add(brandIcon);
        var brandTextPanel = new TableLayoutPanel
        {
            AutoSize = true,
            ColumnCount = 1,
            RowCount = 2,
            BackColor = _palette.SidebarBg
        };
        _sidebarBgControls.Add(brandTextPanel);
        var brandTitleLbl = new Label
        {
            Text = "WinPenguins",
            Font = _brandTitleFont,
            ForeColor = _palette.TextPrimary,
            AutoSize = true,
            Margin = new Padding(0)
        };
        _primaryLabels.Add(brandTitleLbl);
        brandTextPanel.Controls.Add(brandTitleLbl, 0, 0);
        var brandSubLbl = new Label
        {
            Text = $"v{UpdateChecker.GetCurrentVersionText()} · Windows 11",
            Font = _rowDescFont,
            ForeColor = _palette.TextSecondary,
            AutoSize = true,
            Margin = new Padding(0)
        };
        _secondaryLabels.Add(brandSubLbl);
        brandTextPanel.Controls.Add(brandSubLbl, 0, 1);
        brandRow.Controls.Add(brandIcon, 0, 0);
        brandRow.Controls.Add(brandTextPanel, 1, 0);
        sidebarStack.Controls.Add(brandRow, 0, 0);

        var navList = new TableLayoutPanel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            ColumnCount = 1,
            Margin = new Padding(0),
            BackColor = _palette.SidebarBg
        };
        navList.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        _sidebarBgControls.Add(navList);
        sidebarStack.Controls.Add(navList, 0, 1);

        var sidebarTipLbl = new Label
        {
            Text = "Changes preview live. Click Cancel anytime to revert.",
            Font = _rowDescFont,
            ForeColor = _palette.TextSecondary,
            MaximumSize = new Size(190, 0),
            AutoSize = true,
            Margin = new Padding(4, 12, 4, 4)
        };
        _secondaryLabels.Add(sidebarTipLbl);
        sidebarStack.Controls.Add(sidebarTipLbl, 0, 2);

        sidebar.Controls.Add(sidebarStack);
        mainSplit.Controls.Add(sidebar, 0, 0);

        _contentHost = new FluentBufferedPanel
        {
            Dock = DockStyle.Fill,
            BackColor = _palette.WindowBg
        };
        _contentHost.SuspendLayout();
        _layoutSuspendStack.Add(_contentHost);
        _windowBgControls.Add(_contentHost);
        mainSplit.Controls.Add(_contentHost, 1, 0);

        // ===========================
        // Page 1: Penguins & Motion
        // ===========================
        FluentVerticalStack page1 = CreatePage(_contentHost, "Penguins & Motion", "Control colony population, movement pace, appearance, and playful physics.");

        AddSectionHeader(page1, "Mood Presets");
        FluentVerticalStack presetRows = AddCard(page1);
        var presetStrip = new WrappingFlowPanel
        {
            BackColor = _palette.CardBg,
            Margin = new Padding(0, 2, 0, 2)
        };
        _cardBgControls.Add(presetStrip);
        presetStrip.Controls.Add(CreatePresetButton("Chill Study", ApplyChillStudyPreset));
        presetStrip.Controls.Add(CreatePresetButton("Winter Wonderland", ApplyWinterPreset));
        presetStrip.Controls.Add(CreatePresetButton("Party Mode", ApplyPartyPreset));
        presetStrip.Controls.Add(CreatePresetButton("Minimal Taskbar", ApplyMinimalPreset));
        presetRows.Controls.Add(presetStrip);

        AddSectionHeader(page1, "Colony");
        FluentVerticalStack colonyRows = AddCard(page1);
        (_countSlider, _countValueLabel) = AddSliderRow(colonyRows, "Penguin count", "Active penguins roaming windows and desktops", AppSettings.MinPenguins, AppSettings.MaxPenguins, v => v.ToString(CultureInfo.InvariantCulture));
        AddDivider(colonyRows);
        (_speedSlider, _speedValueLabel) = AddSliderRow(colonyRows, "Walk & action speed", "Adjust simulation pacing across frames", 0, AppSettings.MaxFrameDelayMs - AppSettings.MinFrameDelayMs, v => string.Create(CultureInfo.InvariantCulture, $"{45.0 / (AppSettings.MaxFrameDelayMs - v):0.0}x"));
        AddDivider(colonyRows);
        (_alphaSlider, _alphaValueLabel) = AddSliderRow(colonyRows, "Sprite opacity", "Blend translucency across your open apps", 15, 255, v => $"{v * 100 / 255}%");
        AddDivider(colonyRows);
        (_santaSlider, _santaValueLabel) = AddSliderRow(colonyRows, "Santa penguins", "Percentage of festive Santa walkers & climbers", 0, 100, v => $"{v}%");
        AddDivider(colonyRows);
        (_crewSlider, _crewValueLabel) = AddSliderRow(colonyRows, "Special crew mix", "Share of non-Santa penguins spawning with unique roles", 0, 100, v => $"{v}%");
        AddDivider(colonyRows);

        var chipRow = new WrappingFlowPanel
        {
            BackColor = _palette.CardBg,
            Margin = new Padding(0, 4, 0, 2)
        };
        _cardBgControls.Add(chipRow);

        _babyChip = CreateCrewChip("Baby");
        _kingChip = CreateCrewChip("King");
        _chefChip = CreateCrewChip("Chef");
        _djChip = CreateCrewChip("Party DJ");
        _jetpackChip = CreateCrewChip("Jetpack");
        _sleepyChip = CreateCrewChip("Sleepy");

        chipRow.Controls.Add(_babyChip);
        chipRow.Controls.Add(_kingChip);
        chipRow.Controls.Add(_chefChip);
        chipRow.Controls.Add(_djChip);
        chipRow.Controls.Add(_jetpackChip);
        chipRow.Controls.Add(_sleepyChip);
        AddStackedControlRow(colonyRows, "Enabled crew roles", "Click roles to toggle whether they spawn in your colony", chipRow);

        AddSectionHeader(page1, "Physics & Lifelike Habits");
        FluentVerticalStack habitRows = AddCard(page1);
        _personalitiesToggle = AddToggleRow(habitRows, "Unique penguin personalities", "Every penguin gets a unique name, mood, and reactions to pets, grabs, and throws");
        AddDivider(habitRows);
        _hoverNameTagsToggle = AddToggleRow(habitRows, "Show hover name tags", "Display a subtle name & temperament pill when resting your cursor on a penguin");
        _personalitiesToggle.CheckedChanged += (_, _) => _hoverNameTagsToggle.Enabled = _personalitiesToggle.Checked;
        AddDivider(habitRows);
        _idlePausesToggle = AddToggleRow(habitRows, "Occasional idle pauses & glances", "Walkers briefly stop to look around before continuing");
        AddDivider(habitRows);
        _parachutesToggle = AddToggleRow(habitRows, "Umbrella parachutes", "Allow gentle umbrella spawns and mid-air parachute rescues");
        AddDivider(habitRows);
        _neverSplatToggle = AddToggleRow(habitRows, "Never splat from high falls", "Penguins tumble softly back onto their feet after long drops");
        AddDivider(habitRows);
        (_splatSlider, _splatValueLabel) = AddSliderRow(habitRows, "Safe fall height before splat", "Used only when Never Splat is disabled", 100, 2000, v => $"{v} px");
        _neverSplatToggle.CheckedChanged += (_, _) => _splatSlider.Enabled = !_neverSplatToggle.Checked;

        // ===========================
        // Page 2: Colony Roster
        // ===========================
        FluentVerticalStack pageRoster = CreatePage(_contentHost, "Colony Roster", "Inspect every penguin in your active colony, check live moods, rename favorites, and customize roles or personalities.");

        AddSectionHeader(pageRoster, "Active Penguins");
        FluentVerticalStack rosterListCard = AddCard(pageRoster);

        _rosterSummaryLabel = new Label
        {
            Text = "Open Options while WinPenguins is running to inspect your active colony.",
            Font = _rowDescFont,
            ForeColor = _palette.TextSecondary,
            UseMnemonic = false,
            AutoSize = true,
            Margin = new Padding(0, 0, 0, 8)
        };
        _secondaryLabels.Add(_rosterSummaryLabel);
        rosterListCard.Controls.Add(_rosterSummaryLabel);

        _rosterList = new ListBox
        {
            DrawMode = DrawMode.OwnerDrawFixed,
            ItemHeight = 32,
            Height = 192,
            IntegralHeight = false,
            BorderStyle = BorderStyle.None,
            BackColor = _palette.CardBg,
            ForeColor = _palette.TextPrimary,
            Font = _baseFont,
            AccessibleName = "Active Colony Roster",
            Margin = new Padding(0)
        };
        _cardBgControls.Add(_rosterList);
        _rosterList.DrawItem += OnRosterDrawItem;
        _rosterList.SelectedIndexChanged += (_, _) => LoadSelectedRosterPenguin();
        rosterListCard.Controls.Add(_rosterList);

        AddSectionHeader(pageRoster, "Selected Penguin");
        FluentVerticalStack rosterEditCard = AddCard(pageRoster);

        _rosterNameBox = new TextBox
        {
            Font = Font,
            MaxLength = PenguinPersonality.MaxCustomNameLength,
            AccessibleName = "Selected Penguin Name"
        };
        _rosterSaveNameBtn = CreateSecondaryButton("Save Name", 94);
        _rosterSaveNameBtn.Margin = new Padding(0, 0, 6, 0);
        _rosterSaveNameBtn.Click += (_, _) => ApplySelectedRosterName(_rosterNameBox.Text);

        _rosterResetNameBtn = CreateSecondaryButton("Reset Name", 102);
        _rosterResetNameBtn.Click += (_, _) => ApplySelectedRosterName(null);

        var rosterNameRow = new TableLayoutPanel
        {
            AutoSize = true,
            ColumnCount = 3,
            Margin = new Padding(0, 4, 0, 2)
        };
        rosterNameRow.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        rosterNameRow.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        rosterNameRow.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        rosterNameRow.Controls.Add(FluentUi.WrapTextBox(_rosterNameBox, _palette, new Padding(0, 1, 8, 0)), 0, 0);
        rosterNameRow.Controls.Add(_rosterSaveNameBtn, 1, 0);
        rosterNameRow.Controls.Add(_rosterResetNameBtn, 2, 0);
        AddStackedControlRow(rosterEditCard, "Custom name", "Saved across restarts and shown on hover name tags (max 28 characters)", rosterNameRow);
        AddDivider(rosterEditCard);

        _rosterRoleCombo = CreateStyledComboBox(ComboBoxStyle.DropDownList, 215);
        _rosterRoleCombo.Items.AddRange(new object[]
        {
            new ComboItem<PenguinSubType>(PenguinSubType.Normal, "Normal (Classic)"),
            new ComboItem<PenguinSubType>(PenguinSubType.Baby, "Baby Pingu"),
            new ComboItem<PenguinSubType>(PenguinSubType.King, "King Penguin"),
            new ComboItem<PenguinSubType>(PenguinSubType.Chef, "Chef Penguin"),
            new ComboItem<PenguinSubType>(PenguinSubType.DJ, "Party DJ"),
            new ComboItem<PenguinSubType>(PenguinSubType.Jetpack, "Jetpack Acrobat"),
            new ComboItem<PenguinSubType>(PenguinSubType.Sleepy, "Sleepyhead"),
            new ComboItem<PenguinSubType>(PenguinSubType.Santa, "Santa Penguin")
        });
        _rosterRoleCombo.SelectedIndexChanged += OnRosterRoleChanged;
        AddControlRow(rosterEditCard, "Crew role", "Visual accessory and special role behavior", _rosterRoleCombo);
        AddDivider(rosterEditCard);

        _rosterPersonalityCombo = CreateStyledComboBox(ComboBoxStyle.DropDownList, 215);
        foreach (PenguinTemperament temp in Enum.GetValues<PenguinTemperament>())
        {
            _rosterPersonalityCombo.Items.Add(new ComboItem<PenguinTemperament>(temp, PenguinPersonality.GetTemperamentLabel(temp)));
        }
        _rosterPersonalityCombo.SelectedIndexChanged += OnRosterPersonalityChanged;
        AddControlRow(rosterEditCard, "Personality temperament", "Controls reactions to petting, grabs, throws, and cursor proximity", _rosterPersonalityCombo);
        AddDivider(rosterEditCard);

        var rosterActionStrip = new WrappingFlowPanel
        {
            BackColor = _palette.CardBg,
            Margin = new Padding(0, 4, 0, 2)
        };
        _cardBgControls.Add(rosterActionStrip);
        _rosterRandomizeBtn = CreateSecondaryButton("Randomize Character", 162);
        _rosterRandomizeBtn.Margin = new Padding(0, 0, 8, 2);
        _rosterRandomizeBtn.Click += (_, _) => RandomizeSelectedRosterPenguin();
        _rosterRefreshBtn = CreateSecondaryButton("Refresh Roster", 128);
        _rosterRefreshBtn.Margin = new Padding(0, 0, 0, 2);
        _rosterRefreshBtn.Click += (_, _) => RefreshRosterList();
        rosterActionStrip.Controls.Add(_rosterRandomizeBtn);
        rosterActionStrip.Controls.Add(_rosterRefreshBtn);
        AddStackedControlRow(rosterEditCard, "Character actions", "Reroll this penguin's character or refresh live moods", rosterActionStrip);

        // ===========================
        // Page 3: Mouse, Toys & Snow
        // ===========================
        FluentVerticalStack page2 = CreatePage(_contentHost, "Mouse, Toys & Snow", "Direct pointer interactions, interactive desktop toys, and ambient weather.");

        AddSectionHeader(page2, "Quick Toybox");
        FluentVerticalStack toyBoxRows = AddCard(page2);
        var toyStrip = new WrappingFlowPanel
        {
            BackColor = _palette.CardBg,
            Margin = new Padding(0, 2, 0, 2)
        };
        _cardBgControls.Add(toyStrip);

        toyStrip.Controls.Add(CreateQuickActionButton("Drop Fish", PenguinQuickAction.SpawnFish));
        toyStrip.Controls.Add(CreateQuickActionButton("Trampoline", PenguinQuickAction.SpawnTrampoline));
        toyStrip.Controls.Add(CreateQuickActionButton("Twin Portals", PenguinQuickAction.SpawnPortals));
        toyStrip.Controls.Add(CreateQuickActionButton("Clear Toys", PenguinQuickAction.ClearToys));
        toyStrip.Controls.Add(CreateQuickActionButton("Scatter All", PenguinQuickAction.Scatter));
        toyBoxRows.Controls.Add(toyStrip);

        AddSectionHeader(page2, "Cursor & Desktop Atmosphere");
        FluentVerticalStack interactRows = AddCard(page2);
        _interactiveMouseToggle = AddToggleRow(interactRows, "Interactive mouse", "Click to hop & quack, or grab and throw across monitors");
        AddDivider(interactRows);
        _cursorPerchToggle = AddToggleRow(interactRows, "Cursor perch", "Penguins hop onto a stationary cursor — shake quickly to fling off");
        AddDivider(interactRows);
        _cursorAvoidToggle = AddToggleRow(interactRows, "Avoid mouse cursor", "Walkers scatter away whenever your pointer moves close");
        AddDivider(interactRows);
        _snowToggle = AddToggleRow(interactRows, "Let it snow", "Gentle falling snow settling on windows and scattering underfoot");

        // ===========================
        // Page 3: Audio & Ambient
        // ===========================
        FluentVerticalStack page3 = CreatePage(_contentHost, "Audio & Ambient", "Configure sound effects, music-reactive dancing, and smart auto-pause rules.");

        AddSectionHeader(page3, "Music & Sound Effects");
        FluentVerticalStack audioRows = AddCard(page3);
        _musicDanceToggle = AddToggleRow(audioRows, "Dance to playing Windows music", "Detect audio beats via WASAPI and hop in rhythm");
        AddDivider(audioRows);
        _soundEnabledToggle = AddToggleRow(audioRows, "Enable explosion / custom sound", "Plays on hard splats and exit bombs");
        AddDivider(audioRows);
        _actionSoundsToggle = AddToggleRow(audioRows, "Play grab, bounce & chirp sounds", "Play subtle Eep and Quack effects when interacting");
        AddDivider(audioRows);
        (_volumeSlider, _volumeValueLabel) = AddSliderRow(audioRows, "Sound volume", "Master WAV output level", 0, 100, v => $"{v}%");
        AddDivider(audioRows);

        _builtInSoundCombo = CreateStyledComboBox(DropDownStyle: ComboBoxStyle.DropDownList, width: 175);
        _builtInSoundCombo.Items.AddRange(new object[]
        {
            new ComboItem<string>("boom", "Boom (Classic)"),
            new ComboItem<string>("eep", "Eep"),
            new ComboItem<string>("quack", "Quack")
        });
        _customSoundBox = new TextBox { Font = Font };
        var testBtn = CreateSecondaryButton("Test", 74);
        testBtn.Click += (_, _) => _soundPlayer.PlayTest(GetSelectedBuiltInSound(), _customSoundBox.Text.Trim(), _volumeSlider.Value);
        var builtInRight = CreateInlinePair(_builtInSoundCombo, testBtn);
        AddControlRow(audioRows, "Explosion sound effect", "Built-in WAV sound when custom .wav is empty", builtInRight);
        AddDivider(audioRows);

        var browseBtn = CreateSecondaryButton("Browse...", 86);
        browseBtn.Margin = new Padding(0, 0, 6, 0);
        browseBtn.Click += OnBrowseSound;
        var clearBtn = CreateSecondaryButton("Clear", 68);
        clearBtn.Click += (_, _) => _customSoundBox.Text = string.Empty;

        var customRow = new TableLayoutPanel
        {
            AutoSize = true,
            ColumnCount = 3,
            Margin = new Padding(0, 4, 0, 2)
        };
        customRow.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        customRow.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        customRow.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        customRow.Controls.Add(FluentUi.WrapTextBox(_customSoundBox, _palette, new Padding(0, 1, 8, 0)), 0, 0);
        customRow.Controls.Add(browseBtn, 1, 0);
        customRow.Controls.Add(clearBtn, 2, 0);

        AddStackedControlRow(audioRows, "Custom .wav sound (optional)", "Overrides built-in explosion sound when set", customRow);

        AddSectionHeader(page3, "Smart Auto-Pause");
        FluentVerticalStack pauseRows = AddCard(page3);
        _hideFullscreenToggle = AddToggleRow(pauseRows, "Hide during fullscreen apps & games", "Automatically pauses overlay when a borderless/fullscreen app is active");
        AddDivider(pauseRows);
        _pauseFocusToggle = AddToggleRow(pauseRows, "Pause during Presentation Mode / Focus Assist", "Respects Windows Quiet Hours and active presentations");
        AddDivider(pauseRows);
        _pauseBatterySaverToggle = AddToggleRow(pauseRows, "Pause on Windows Battery Saver", "Conserves power when laptop battery saver engages");
        AddDivider(pauseRows);
        _pauseRecordingToggle = AddToggleRow(pauseRows, "Pause while recording / streaming apps run", "Stops desktop activity whenever matching executables are open");

        _recordingProcBox = new TextBox { Font = Font };
        _pauseRecordingToggle.CheckedChanged += (_, _) => _recordingProcBox.Enabled = _pauseRecordingToggle.Checked;
        Control recHost = FluentUi.WrapTextBox(_recordingProcBox, _palette, new Padding(0, 6, 0, 2));
        recHost.Dock = DockStyle.None;
        pauseRows.Controls.Add(recHost);

        // ===========================
        // Page 4: Display & Monitors
        // ===========================
        FluentVerticalStack page4 = CreatePage(_contentHost, "Display & Monitors", "Multi-monitor DPI scaling, window layering, frame pacing, and exclusions.");

        AddSectionHeader(page4, "Rendering & Scaling");
        FluentVerticalStack renderRows = AddCard(page4);

        _scaleCombo = CreateStyledComboBox(ComboBoxStyle.DropDownList, 235);
        _scaleCombo.Items.AddRange(new object[]
        {
            new ComboItem<SpriteScaleMode>(SpriteScaleMode.Auto, "Auto (Follow each monitor DPI)"),
            new ComboItem<SpriteScaleMode>(SpriteScaleMode.X1, "100% (32×32 Classic)"),
            new ComboItem<SpriteScaleMode>(SpriteScaleMode.X1_5, "150% (48×48)"),
            new ComboItem<SpriteScaleMode>(SpriteScaleMode.X2, "200% (64×64 Sharp)"),
            new ComboItem<SpriteScaleMode>(SpriteScaleMode.X3, "300% (96×96 Big)")
        });
        _scaleCombo.SelectedIndexChanged += (_, _) => ScheduleLiveApply();
        AddControlRow(renderRows, "Sprite size scale", "Per-monitor Auto scales penguins dynamically per screen", _scaleCombo);
        AddDivider(renderRows);

        _layerCombo = CreateStyledComboBox(ComboBoxStyle.DropDownList, 235);
        _layerCombo.Items.AddRange(new object[]
        {
            new ComboItem<OverlayLayerMode>(OverlayLayerMode.AboveWindows, "Above windows (Overlay)"),
            new ComboItem<OverlayLayerMode>(OverlayLayerMode.DesktopOnly, "Desktop wallpaper level only")
        });
        _layerCombo.SelectedIndexChanged += (_, _) => ScheduleLiveApply();
        AddControlRow(renderRows, "Overlay layer", "Choose whether penguins walk on open app windows or only on desktop", _layerCombo);
        AddDivider(renderRows);

        _fpsCombo = CreateStyledComboBox(ComboBoxStyle.DropDownList, 235);
        _fpsCombo.Items.AddRange(new object[]
        {
            new ComboItem<int>(60, "60 FPS (Low power)"),
            new ComboItem<int>(120, "120 FPS (Recommended)"),
            new ComboItem<int>(240, "240 FPS (Ultra smooth)")
        });
        _fpsCombo.SelectedIndexChanged += (_, _) => ScheduleLiveApply();
        AddControlRow(renderRows, "Render frame rate", "High-resolution DirectComposition refresh target", _fpsCombo);

        AddSectionHeader(page4, "Windows & Startup");
        FluentVerticalStack winRows = AddCard(page4);
        _primaryOnlyToggle = AddToggleRow(winRows, "Primary monitor only", "Restrict roaming to your main display instead of all monitors");
        AddDivider(winRows);
        _ignoreMaxToggle = AddToggleRow(winRows, "Ignore maximized windows", "Walk cleanly along taskbar and floating popups instead of window bottoms");
        AddDivider(winRows);
        _startupToggle = AddToggleRow(winRows, "Launch automatically with Windows", "Start minimized to system tray when you sign in");
        AddDivider(winRows);

        _ignoredProcessesBox = new TextBox
        {
            Multiline = true,
            AcceptsReturn = true,
            ScrollBars = ScrollBars.Vertical,
            Font = Font
        };
        Control ignHost = FluentUi.WrapTextBox(_ignoredProcessesBox, _palette, new Padding(0, 6, 0, 2), height: 74);
        ignHost.Dock = DockStyle.None;
        AddStackedControlRow(winRows, "Ignored applications (No collisions / No fullscreen pause)", "Comma or newline separated process names (e.g. spotify, discord, obs64)", ignHost);

        // ===========================
        // Page 5: Themes & Hotkeys
        // ===========================
        FluentVerticalStack page5 = CreatePage(_contentHost, "Themes & Hotkeys", "Switch built-in sprite styles, import custom packs, and bind your global pause shortcut.");

        AddSectionHeader(page5, "Theme Studio");
        FluentVerticalStack themeRows = AddCard(page5);

        var themeLeft = new FluentVerticalStack
        {
            BackColor = _palette.CardBg,
            Margin = new Padding(0)
        };
        _cardBgControls.Add(themeLeft);
        var activePackLbl = new Label
        {
            Text = "Active sprite pack",
            Font = _rowTitleFont,
            ForeColor = _palette.TextPrimary,
            AutoSize = true,
            Margin = new Padding(0, 0, 0, 6)
        };
        _primaryLabels.Add(activePackLbl);
        themeLeft.Controls.Add(activePackLbl);

        _themeCombo = CreateStyledComboBox(ComboBoxStyle.DropDownList, 280);
        _themeCombo.Margin = new Padding(0, 0, 0, 10);
        _themeCombo.SelectedIndexChanged += (_, _) =>
        {
            if (_suppressThemeEvents)
            {
                return;
            }

            RefreshThemePreview();
            ScheduleLiveApply();
        };
        themeLeft.Controls.Add(_themeCombo);

        var themeActions = new WrappingFlowPanel
        {
            Margin = new Padding(0, 0, 0, 8)
        };
        var importBtn = new FluentButton(_palette, primary: true)
        {
            Text = "Import GIF / Aseprite...",
            AutoSize = true,
            MinimumSize = new Size(182, 32),
            Margin = new Padding(0, 0, 8, 4)
        };
        importBtn.Click += OnImportGifOrAsepriteTheme;
        var createSampleBtn = CreateSecondaryButton("Create Sample", 118);
        createSampleBtn.Margin = new Padding(0, 0, 8, 4);
        createSampleBtn.Click += OnCreateSampleTheme;
        var openThemesBtn = CreateSecondaryButton("Open Folder", 104);
        openThemesBtn.Margin = new Padding(0, 0, 0, 4);
        openThemesBtn.Click += OnOpenThemesFolder;

        themeActions.Controls.Add(importBtn);
        themeActions.Controls.Add(createSampleBtn);
        themeActions.Controls.Add(openThemesBtn);
        themeLeft.Controls.Add(themeActions);

        var themeHelpLbl = new Label
        {
            Text = $"Tip: Drag & drop a .gif or Aseprite .json here, or drop packs into:\r\n{ThemeDiscovery.UserThemesDirectory}",
            Font = _rowDescFont,
            ForeColor = _palette.TextSecondary,
            UseMnemonic = false,
            AutoSize = true,
            Margin = new Padding(0, 2, 0, 0)
        };
        _secondaryLabels.Add(themeHelpLbl);
        themeLeft.Controls.Add(themeHelpLbl);

        if (themeRows.Parent is Control themeCard)
        {
            themeCard.AllowDrop = true;
            themeCard.DragEnter += OnThemeCardDragEnter;
            themeCard.DragDrop += OnThemeCardDragDrop;
        }

        var previewStage = new FluentBufferedPanel
        {
            Size = new Size(92, 110),
            Padding = new Padding(4),
            Margin = new Padding(0),
            BackColor = _palette.CardBg
        };
        _previewPictureBox = new PictureBox
        {
            Size = new Size(84, 84),
            Location = new Point(4, 2),
            BackColor = Color.FromArgb(24, 30, 44),
            BorderStyle = BorderStyle.FixedSingle,
            SizeMode = PictureBoxSizeMode.CenterImage
        };
        _previewCaptionLabel = new Label
        {
            Text = "Preview",
            Font = _rowDescFont,
            ForeColor = _palette.TextSecondary,
            Location = new Point(4, 90),
            Size = new Size(84, 18),
            TextAlign = ContentAlignment.MiddleCenter
        };
        previewStage.Controls.Add(_previewPictureBox);
        previewStage.Controls.Add(_previewCaptionLabel);

        var themeSplit = new FluentSideBySidePanel(themeLeft, previewStage, _palette.CardBg);
        _cardBgControls.Add(themeSplit);
        _cardBgControls.Add(previewStage);
        themeRows.Controls.Add(themeSplit);

        AddSectionHeader(page5, "Global Pause Shortcut");
        FluentVerticalStack hotkeyRows = AddCard(page5);
        _enableHotkeyToggle = AddToggleRow(hotkeyRows, "Enable global pause / resume shortcut", "Works system-wide from any app");
        AddDivider(hotkeyRows);

        _hotkeyCombo = CreateStyledComboBox(ComboBoxStyle.DropDown, 175);
        foreach (string preset in GlobalHotkeyParser.Presets)
        {
            _hotkeyCombo.Items.Add(preset);
        }
        _hotkeyStatusLabel = new Label
        {
            AutoSize = true,
            Anchor = AnchorStyles.Left,
            Font = _rowDescFont,
            Margin = new Padding(10, 5, 0, 0)
        };
        var hotkeyRight = CreateInlinePair(_hotkeyCombo, _hotkeyStatusLabel);
        AddControlRow(hotkeyRows, "Key combination", "Requires Modifier + Key (e.g. Ctrl+Alt+P)", hotkeyRight);

        _enableHotkeyToggle.CheckedChanged += (_, _) =>
        {
            _hotkeyCombo.Enabled = _enableHotkeyToggle.Checked;
            UpdateHotkeyStatusLabel();
        };
        _hotkeyCombo.TextChanged += (_, _) => UpdateHotkeyStatusLabel();

        // Populate sidebar navigation items
        AddNavItem(navList, 0, FluentNavIcon.Penguins, "Penguins & Motion", (Panel)page1.Parent!);
        AddNavItem(navList, RosterPageIndex, FluentNavIcon.Roster, "Colony Roster", (Panel)pageRoster.Parent!);
        AddNavItem(navList, 2, FluentNavIcon.Toys, "Mouse, Toys & Snow", (Panel)page2.Parent!);
        AddNavItem(navList, 3, FluentNavIcon.Audio, "Audio & Ambient", (Panel)page3.Parent!);
        AddNavItem(navList, 4, FluentNavIcon.Display, "Display & Monitors", (Panel)page4.Parent!);
        AddNavItem(navList, ThemesPageIndex, FluentNavIcon.Themes, "Themes & Hotkeys", (Panel)page5.Parent!);
        RefreshRosterList();
        SelectPage(Math.Clamp(initialPageIndex, 0, _pages.Count - 1));

        // Bottom footer action bar
        var footerPanel = new FluentBufferedPanel
        {
            Dock = DockStyle.Fill,
            Height = 58,
            Padding = new Padding(18, 12, 22, 12),
            BackColor = _palette.SidebarBg
        };
        _sidebarBgControls.Add(footerPanel);
        footerPanel.Paint += (_, e) =>
        {
            using var pen = new Pen(_palette.Divider, 1f);
            e.Graphics.DrawLine(pen, 0, 0, footerPanel.Width, 0);
        };

        var buttonBar = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            ColumnCount = 4,
            BackColor = _palette.SidebarBg
        };
        _sidebarBgControls.Add(buttonBar);
        buttonBar.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        buttonBar.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        buttonBar.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        buttonBar.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));

        var resetBtn = CreateSecondaryButton("Reset Defaults", 122);
        resetBtn.Anchor = AnchorStyles.Left;
        resetBtn.Click += (_, _) =>
        {
            LoadFromSettings(new AppSettings());
            ScheduleLiveApply();
        };

        _previewTimer = new System.Windows.Forms.Timer { Interval = 95 };
        _previewTimer.Tick += OnPreviewTimerTick;

        _liveApplyTimer = new System.Windows.Forms.Timer { Interval = 110 };
        _liveApplyTimer.Tick += (_, _) =>
        {
            _liveApplyTimer.Stop();
            if (!IsDisposed)
            {
                ApplyCurrent();
                _applied = true;
            }
        };

        var okBtn = new FluentButton(_palette, primary: true)
        {
            Text = "OK",
            DialogResult = DialogResult.OK,
            Size = new Size(92, 32),
            Margin = new Padding(8, 0, 0, 0)
        };
        okBtn.Click += (_, _) =>
        {
            _liveApplyTimer.Stop();
            ApplyCurrent();
        };

        var cancelBtn = CreateSecondaryButton("Cancel", 92);
        cancelBtn.DialogResult = DialogResult.Cancel;
        cancelBtn.Margin = new Padding(8, 0, 0, 0);

        var applyBtn = CreateSecondaryButton("Apply", 92);
        applyBtn.Margin = new Padding(8, 0, 0, 0);
        applyBtn.Click += (_, _) =>
        {
            _liveApplyTimer.Stop();
            ApplyCurrent();
            _applied = true;
        };

        buttonBar.Controls.Add(resetBtn, 0, 0);
        buttonBar.Controls.Add(okBtn, 1, 0);
        buttonBar.Controls.Add(cancelBtn, 2, 0);
        buttonBar.Controls.Add(applyBtn, 3, 0);
        footerPanel.Controls.Add(buttonBar);

        rootLayout.Controls.Add(mainSplit, 0, 0);
        rootLayout.Controls.Add(footerPanel, 0, 1);

        Controls.Add(rootLayout);
        AcceptButton = okBtn;
        CancelButton = cancelBtn;

        SystemEvents.UserPreferenceChanged += OnUserPreferenceChanged;

        LoadFromSettings(currentSettings);
        for (int i = _layoutSuspendStack.Count - 1; i >= 0; i--)
        {
            _layoutSuspendStack[i].ResumeLayout(performLayout: false);
        }
        _layoutSuspendStack.Clear();
        ResumeLayout(performLayout: true);
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        _previewTimer.Stop();
        _liveApplyTimer.Stop();
        if (DialogResult == DialogResult.Cancel && _applied)
        {
            _applied = false;
            _applyCallback(_original.Clone());
        }

        base.OnFormClosing(e);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            SystemEvents.UserPreferenceChanged -= OnUserPreferenceChanged;
            _previewTimer.Stop();
            _liveApplyTimer.Stop();
            _previewPictureBox.Image = null;
        }

        base.Dispose(disposing);

        if (disposing)
        {
            _previewTimer.Dispose();
            _liveApplyTimer.Dispose();
            ClearPreviewFrames();
            _brandBitmap.Dispose();
        }
    }

    private void ApplyCurrent()
    {
        AppSettings updated = BuildSettings();
        ResultingSettings = updated;
        _applyCallback(updated);
    }

    private AppSettings BuildSettings()
    {
        string rawHotkey = _hotkeyCombo.Text.Trim();
        string normalizedHotkey = GlobalHotkeyParser.TryParse(rawHotkey, out _, out _, out string clean)
            ? clean
            : _original.PauseHotkey;

        var settings = new AppSettings
        {
            PenguinCount = _countSlider.Value,
            FrameDelayMs = AppSettings.MaxFrameDelayMs - _speedSlider.Value,
            Opacity = (byte)_alphaSlider.Value,
            SantaPercent = _santaSlider.Value,
            SpecialCrewPercent = _crewSlider.Value,
            AllowBabyPenguins = _babyChip.Checked,
            AllowKingPenguins = _kingChip.Checked,
            AllowChefPenguins = _chefChip.Checked,
            AllowDjPenguins = _djChip.Checked,
            AllowJetpackPenguins = _jetpackChip.Checked,
            AllowSleepyPenguins = _sleepyChip.Checked,
            EnablePersonalities = _personalitiesToggle.Checked,
            ShowHoverNameTags = _hoverNameTagsToggle.Checked,
            EnableIdlePauses = _idlePausesToggle.Checked,
            EnableParachutes = _parachutesToggle.Checked,
            NeverSplat = _neverSplatToggle.Checked,
            SplatDistance = _splatSlider.Value,
            ThemeName = GetSelectedThemeName(),
            ScaleMode = ((ComboItem<SpriteScaleMode>)_scaleCombo.SelectedItem!).Value,
            LayerMode = ((ComboItem<OverlayLayerMode>)_layerCombo.SelectedItem!).Value,
            TargetFps = ((ComboItem<int>)_fpsCombo.SelectedItem!).Value,
            InteractiveMouse = _interactiveMouseToggle.Checked,
            CursorAvoidance = _cursorAvoidToggle.Checked,
            CursorPerch = _cursorPerchToggle.Checked,
            EnableSnow = _snowToggle.Checked,
            EnableMusicDancing = _musicDanceToggle.Checked,
            IgnoreMaximizedWindows = _ignoreMaxToggle.Checked,
            HideInFullscreen = _hideFullscreenToggle.Checked,
            PauseOnBatterySaver = _pauseBatterySaverToggle.Checked,
            PauseOnPresentationOrFocus = _pauseFocusToggle.Checked,
            PauseWhenRecording = _pauseRecordingToggle.Checked,
            RecordingProcesses = _recordingProcBox.Text.Trim(),
            PrimaryMonitorOnly = _primaryOnlyToggle.Checked,
            LaunchAtStartup = _startupToggle.Checked,
            SoundEnabled = _soundEnabledToggle.Checked,
            EnableActionSounds = _actionSoundsToggle.Checked,
            SoundVolume = _volumeSlider.Value,
            BuiltInSound = GetSelectedBuiltInSound(),
            CustomSoundPath = _customSoundBox.Text.Trim(),
            EnablePauseHotkey = _enableHotkeyToggle.Checked,
            PauseHotkey = normalizedHotkey,
            IgnoredProcesses = _ignoredProcessesBox.Text.Trim()
        };
        settings.Normalize();
        return settings;
    }

    private void LoadFromSettings(AppSettings s)
    {
        _loadingSettings = true;
        try
        {
            AppSettings copy = s.Clone();
            copy.Normalize();

            _countSlider.Value = copy.PenguinCount;
            _speedSlider.Value = AppSettings.MaxFrameDelayMs - copy.FrameDelayMs;
            _alphaSlider.Value = copy.Opacity;
            _santaSlider.Value = copy.SantaPercent;
            _crewSlider.Value = copy.SpecialCrewPercent;
            _babyChip.Checked = copy.AllowBabyPenguins;
            _kingChip.Checked = copy.AllowKingPenguins;
            _chefChip.Checked = copy.AllowChefPenguins;
            _djChip.Checked = copy.AllowDjPenguins;
            _jetpackChip.Checked = copy.AllowJetpackPenguins;
            _sleepyChip.Checked = copy.AllowSleepyPenguins;
            _personalitiesToggle.Checked = copy.EnablePersonalities;
            _hoverNameTagsToggle.Checked = copy.ShowHoverNameTags;
            _hoverNameTagsToggle.Enabled = copy.EnablePersonalities;
            _idlePausesToggle.Checked = copy.EnableIdlePauses;
            _parachutesToggle.Checked = copy.EnableParachutes;
            _neverSplatToggle.Checked = copy.NeverSplat;
            _splatSlider.Value = Math.Clamp(copy.SplatDistance, _splatSlider.Minimum, _splatSlider.Maximum);
            _splatSlider.Enabled = !copy.NeverSplat;

            _interactiveMouseToggle.Checked = copy.InteractiveMouse;
            _cursorPerchToggle.Checked = copy.CursorPerch;
            _cursorAvoidToggle.Checked = copy.CursorAvoidance;
            _snowToggle.Checked = copy.EnableSnow;

            _musicDanceToggle.Checked = copy.EnableMusicDancing;
            _soundEnabledToggle.Checked = copy.SoundEnabled;
            _actionSoundsToggle.Checked = copy.EnableActionSounds;
            _volumeSlider.Value = copy.SoundVolume;
            SelectComboValue(_builtInSoundCombo, copy.BuiltInSound);
            _customSoundBox.Text = copy.CustomSoundPath;
            _hideFullscreenToggle.Checked = copy.HideInFullscreen;
            _pauseFocusToggle.Checked = copy.PauseOnPresentationOrFocus;
            _pauseBatterySaverToggle.Checked = copy.PauseOnBatterySaver;
            _pauseRecordingToggle.Checked = copy.PauseWhenRecording;
            _recordingProcBox.Text = copy.RecordingProcesses;
            _recordingProcBox.Enabled = copy.PauseWhenRecording;

            SelectComboValue(_scaleCombo, copy.ScaleMode);
            SelectComboValue(_layerCombo, copy.LayerMode);
            SelectComboValue(_fpsCombo, copy.TargetFps);
            _primaryOnlyToggle.Checked = copy.PrimaryMonitorOnly;
            _ignoreMaxToggle.Checked = copy.IgnoreMaximizedWindows;
            _startupToggle.Checked = copy.LaunchAtStartup;
            _ignoredProcessesBox.Text = copy.IgnoredProcesses;

            PopulateThemeList(copy.ThemeName);
            _enableHotkeyToggle.Checked = copy.EnablePauseHotkey;
            _hotkeyCombo.Text = copy.PauseHotkey;
            _hotkeyCombo.Enabled = copy.EnablePauseHotkey;

            UpdateHotkeyStatusLabel();
            UpdateAllSliderLabels();
        }
        finally
        {
            _loadingSettings = false;
        }
    }

    private void PopulateThemeList(string selectedThemeName)
    {
        _suppressThemeEvents = true;
        try
        {
            _themeCombo.Items.Clear();
            IReadOnlyList<ThemeDescriptor> themes = ThemeDiscovery.ListThemes();
            foreach (ThemeDescriptor theme in themes)
            {
                string label = theme.IsBuiltIn ? $"{theme.Name} (Built-in)" : $"{theme.Name} (Custom Pack)";
                _themeCombo.Items.Add(new ComboItem<string>(theme.Name, label));
            }

            SelectComboValue(_themeCombo, selectedThemeName);
        }
        finally
        {
            _suppressThemeEvents = false;
        }

        RefreshThemePreview();
    }

    private string GetSelectedThemeName() =>
        (_themeCombo.SelectedItem as ComboItem<string>)?.Value ?? "Classic";

    private string GetSelectedBuiltInSound() =>
        (_builtInSoundCombo.SelectedItem as ComboItem<string>)?.Value ?? "boom";

    private void UpdateHotkeyStatusLabel()
    {
        if (!_enableHotkeyToggle.Checked)
        {
            _hotkeyStatusLabel.ForeColor = _palette.TextSecondary;
            _hotkeyStatusLabel.Text = "Disabled";
            return;
        }

        if (GlobalHotkeyParser.TryParse(_hotkeyCombo.Text, out _, out _, out string normalized))
        {
            _hotkeyStatusLabel.ForeColor = _palette.SuccessText;
            _hotkeyStatusLabel.Text = $"Valid: {normalized}";
        }
        else
        {
            _hotkeyStatusLabel.ForeColor = _palette.DangerText;
            _hotkeyStatusLabel.Text = "Use Modifier+Key";
        }
    }

    private void UpdateAllSliderLabels()
    {
        _countValueLabel.Text = _countSlider.Value.ToString(CultureInfo.InvariantCulture);
        _speedValueLabel.Text = string.Create(CultureInfo.InvariantCulture, $"{45.0 / (AppSettings.MaxFrameDelayMs - _speedSlider.Value):0.0}x");
        _alphaValueLabel.Text = string.Create(CultureInfo.InvariantCulture, $"{_alphaSlider.Value * 100 / 255}%");
        _santaValueLabel.Text = string.Create(CultureInfo.InvariantCulture, $"{_santaSlider.Value}%");
        _crewValueLabel.Text = string.Create(CultureInfo.InvariantCulture, $"{_crewSlider.Value}%");
        _splatValueLabel.Text = string.Create(CultureInfo.InvariantCulture, $"{_splatSlider.Value} px");
        _volumeValueLabel.Text = string.Create(CultureInfo.InvariantCulture, $"{_volumeSlider.Value}%");
    }

    private void OnBrowseSound(object? sender, EventArgs e)
    {
        using var dlg = new OpenFileDialog
        {
            Title = "Select Sound File",
            Filter = "Wave Files (*.wav)|*.wav",
            CheckFileExists = true
        };
        if (dlg.ShowDialog(this) == DialogResult.OK)
        {
            _customSoundBox.Text = dlg.FileName;
        }
    }

    private void OnOpenThemesFolder(object? sender, EventArgs e)
    {
        Directory.CreateDirectory(ThemeDiscovery.UserThemesDirectory);
        using Process? proc = Process.Start(new ProcessStartInfo("explorer.exe", ThemeDiscovery.UserThemesDirectory)
        {
            UseShellExecute = true
        });
    }

    private void OnCreateSampleTheme(object? sender, EventArgs e)
    {
        string folder = SpriteCatalog.CreateSampleTheme();
        PopulateThemeList("SampleCustom");
        MessageBox.Show(
            this,
            $"Sample PNG theme exported to:\r\n{folder}\r\n\r\nEdit the PNGs or theme.json to customize sprites, or select SampleCustom now to test!",
            "Sample Theme Created",
            MessageBoxButtons.OK,
            MessageBoxIcon.Information);
    }

    private void OnImportGifOrAsepriteTheme(object? sender, EventArgs e)
    {
        using var dlg = new OpenFileDialog
        {
            Title = "Import Animated GIF or Aseprite JSON Sprite Sheet",
            Filter = "Animated GIF or Aseprite JSON (*.gif;*.json)|*.gif;*.json|All files (*.*)|*.*",
            CheckFileExists = true
        };
        if (dlg.ShowDialog(this) != DialogResult.OK)
        {
            return;
        }

        ImportThemeFile(dlg.FileName);
    }

    private void OnThemeCardDragEnter(object? sender, DragEventArgs e)
    {
        if (TryExtractThemeDropPath(e.Data, out _))
        {
            e.Effect = DragDropEffects.Copy;
        }
        else
        {
            e.Effect = DragDropEffects.None;
        }
    }

    private void OnThemeCardDragDrop(object? sender, DragEventArgs e)
    {
        if (TryExtractThemeDropPath(e.Data, out string? path) && path != null)
        {
            ImportThemeFile(path);
        }
    }

    private static bool TryExtractThemeDropPath(IDataObject? data, out string? path)
    {
        path = null;
        if (data?.GetData(DataFormats.FileDrop) is string[] files && files.Length > 0)
        {
            foreach (string f in files)
            {
                if (f.EndsWith(".gif", StringComparison.OrdinalIgnoreCase) ||
                    f.EndsWith(".json", StringComparison.OrdinalIgnoreCase))
                {
                    path = f;
                    return true;
                }
            }
        }
        return false;
    }

    private void ImportThemeFile(string sourcePath)
    {
        try
        {
            (string themeName, string folderPath) = SpriteCatalog.ImportThemeFromGifOrAseprite(sourcePath);
            PopulateThemeList(themeName);
            ScheduleLiveApply();
            MessageBox.Show(
                this,
                $"Imported theme '{themeName}' to:\r\n{folderPath}\r\n\r\nIt is now selected and ready!",
                "Theme Imported",
                MessageBoxButtons.OK,
                MessageBoxIcon.Information);
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                this,
                $"Could not import theme from '{Path.GetFileName(sourcePath)}':\r\n{ex.Message}",
                "Import Failed",
                MessageBoxButtons.OK,
                MessageBoxIcon.Warning);
        }
    }

    private void ScheduleLiveApply()
    {
        if (_loadingSettings || _liveApplyTimer is null)
        {
            return;
        }

        _liveApplyTimer.Stop();
        _liveApplyTimer.Start();
    }

    private void OnUserPreferenceChanged(object? sender, UserPreferenceChangedEventArgs e)
    {
        if (e.Category is UserPreferenceCategory.General or UserPreferenceCategory.Color or UserPreferenceCategory.Desktop)
        {
            if (IsHandleCreated && InvokeRequired)
            {
                BeginInvoke(ApplySystemThemeChange);
            }
            else if (!IsDisposed)
            {
                ApplySystemThemeChange();
            }
        }
    }

    private void ApplySystemThemeChange()
    {
        if (!_palette.RefreshFromSystem())
        {
            return;
        }

        FluentUi.ApplyDwmOnly(this, _palette);
        for (int i = 0; i < _windowBgControls.Count; i++) _windowBgControls[i].BackColor = _palette.WindowBg;
        for (int i = 0; i < _sidebarBgControls.Count; i++) _sidebarBgControls[i].BackColor = _palette.SidebarBg;
        for (int i = 0; i < _cardBgControls.Count; i++) _cardBgControls[i].BackColor = _palette.CardBg;
        for (int i = 0; i < _dividerControls.Count; i++) _dividerControls[i].BackColor = _palette.Divider;
        for (int i = 0; i < _primaryLabels.Count; i++) _primaryLabels[i].ForeColor = _palette.TextPrimary;
        for (int i = 0; i < _secondaryLabels.Count; i++) _secondaryLabels[i].ForeColor = _palette.TextSecondary;
        for (int i = 0; i < _accentLabels.Count; i++) _accentLabels[i].ForeColor = _palette.Accent;
        for (int i = 0; i < _styledCombos.Count; i++) _styledCombos[i].SyncColors();
        _rosterList.ForeColor = _palette.TextPrimary;
        _rosterList.Invalidate();
        UpdateHotkeyStatusLabel();
        Invalidate(true);
    }

    private void ApplyMoodPreset(Action<AppSettings> mutate)
    {
        AppSettings next = BuildSettings();
        mutate(next);
        next.Normalize();
        LoadFromSettings(next);
        ScheduleLiveApply();
    }

    private void ApplyChillStudyPreset() => ApplyMoodPreset(s =>
    {
        s.PenguinCount = 6;
        s.FrameDelayMs = 48;
        s.Opacity = 230;
        s.SantaPercent = 0;
        s.EnableSnow = false;
        s.CursorPerch = true;
        s.CursorAvoidance = false;
        s.PauseOnPresentationOrFocus = true;
        s.EnableMusicDancing = true;
    });

    private void ApplyWinterPreset() => ApplyMoodPreset(s =>
    {
        s.PenguinCount = 14;
        s.FrameDelayMs = 45;
        s.Opacity = 255;
        s.ThemeName = "SmoothHD";
        s.SantaPercent = 35;
        s.SpecialCrewPercent = 30;
        s.EnableSnow = true;
        s.EnableParachutes = true;
        s.NeverSplat = true;
    });

    private void ApplyPartyPreset() => ApplyMoodPreset(s =>
    {
        s.PenguinCount = 24;
        s.FrameDelayMs = 34;
        s.Opacity = 255;
        s.SpecialCrewPercent = 65;
        s.AllowDjPenguins = true;
        s.AllowJetpackPenguins = true;
        s.EnableMusicDancing = true;
        s.CursorPerch = true;
        s.NeverSplat = true;
        s.EnableActionSounds = true;
    });

    private void ApplyMinimalPreset() => ApplyMoodPreset(s =>
    {
        s.PenguinCount = 4;
        s.FrameDelayMs = 50;
        s.Opacity = 210;
        s.SpecialCrewPercent = 0;
        s.IgnoreMaximizedWindows = true;
        s.EnableSnow = false;
        s.SoundEnabled = false;
        s.EnableActionSounds = false;
    });

    private FluentChipButton CreateCrewChip(string text)
    {
        var chip = new FluentChipButton(_palette, text)
        {
            Margin = new Padding(0, 0, 6, 0)
        };
        chip.CheckedChanged += (_, _) => ScheduleLiveApply();
        return chip;
    }

    private FluentButton CreatePresetButton(string label, Action onClick)
    {
        var btn = new FluentButton(_palette, primary: false)
        {
            Text = label,
            AutoSize = true,
            MinimumSize = new Size(106, 30),
            Margin = new Padding(0, 0, 8, 2)
        };
        btn.Click += (_, _) => onClick();
        return btn;
    }

    private void RefreshThemePreview()
    {
        string targetTheme = GetSelectedThemeName();
        if (_previewFrames.Count > 0 && string.Equals(_previewThemeName, targetTheme, StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        _previewTimer.Stop();
        _previewPictureBox.Image = null;
        ClearPreviewFrames();

        _previewThemeName = targetTheme;
        _previewCaptionLabel.Text = _previewThemeName;

        try
        {
            SpriteSheet walker = SpriteCatalog.LoadWalkerPreviewSheet(_previewThemeName);
            bool smoothHd = _previewThemeName.Equals("SmoothHD", StringComparison.OrdinalIgnoreCase);
            for (int i = 0; i < walker.Spec.FrameCount; i++)
            {
                SpriteFrame frame = walker.GetFrame(FacingDirection.Right, i);
                _previewFrames.Add(RenderPreviewCardFrame(frame, smoothHd));
            }

            _previewFrameIndex = 0;
            if (_previewFrames.Count > 0)
            {
                _previewPictureBox.Image = _previewFrames[0];
                if (_previewFrames.Count > 1 && _activePageIndex == ThemesPageIndex)
                {
                    _previewTimer.Start();
                }
            }
        }
        catch
        {
            // Keep dialog resilient if a custom pack has incomplete preview assets.
        }
    }

    private void OnPreviewTimerTick(object? sender, EventArgs e)
    {
        if (_previewFrames.Count <= 1 || IsDisposed)
        {
            return;
        }

        _previewFrameIndex = (_previewFrameIndex + 1) % _previewFrames.Count;
        _previewPictureBox.Image = _previewFrames[_previewFrameIndex];
    }

    private void ClearPreviewFrames()
    {
        for (int i = 0; i < _previewFrames.Count; i++)
        {
            _previewFrames[i].Dispose();
        }
        _previewFrames.Clear();
    }

    private static Bitmap RenderPreviewCardFrame(SpriteFrame frame, bool smoothHd)
    {
        const int cardSize = 72;
        var card = new Bitmap(cardSize, cardSize, PixelFormat.Format32bppPArgb);
        using var spriteBmp = new Bitmap(frame.Width, frame.Height, PixelFormat.Format32bppPArgb);
        BitmapData data = spriteBmp.LockBits(
            new Rectangle(0, 0, frame.Width, frame.Height),
            ImageLockMode.WriteOnly,
            PixelFormat.Format32bppPArgb);
        try
        {
            int[] signed = new int[frame.Pixels.Length];
            Buffer.BlockCopy(frame.Pixels, 0, signed, 0, frame.Pixels.Length * 4);
            for (int row = 0; row < frame.Height; row++)
            {
                Marshal.Copy(signed, row * frame.Width, data.Scan0 + (row * data.Stride), frame.Width);
            }
        }
        finally
        {
            spriteBmp.UnlockBits(data);
        }

        using Graphics g = Graphics.FromImage(card);
        g.Clear(Color.Transparent);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.InterpolationMode = smoothHd ? InterpolationMode.HighQualityBicubic : InterpolationMode.NearestNeighbor;
        g.PixelOffsetMode = PixelOffsetMode.Half;

        using (var shadowBrush = new SolidBrush(Color.FromArgb(120, 0, 0, 0)))
        {
            g.FillEllipse(shadowBrush, 16, 58, 40, 8);
        }

        const int drawSize = 52;
        int offsetX = (cardSize - drawSize) / 2;
        int offsetY = 62 - drawSize;
        g.DrawImage(spriteBmp, new Rectangle(offsetX, offsetY, drawSize, drawSize));
        return card;
    }

    private void AddNavItem(TableLayoutPanel navList, int index, FluentNavIcon icon, string text, Panel pagePanel)
    {
        var btn = new FluentNavButton(_palette, icon, text)
        {
            Dock = DockStyle.Top,
            Margin = new Padding(0, 2, 0, 2)
        };
        btn.Click += (_, _) => SelectPage(index);
        navList.Controls.Add(btn, 0, index);
        _pages.Add((btn, pagePanel));
    }

    internal int PageCount => _pages.Count;

    internal void SelectPage(int activeIndex)
    {
        _activePageIndex = activeIndex;
        bool hasRedrawLock = _contentHost.IsHandleCreated;
        if (hasRedrawLock)
        {
            _ = NativeMethods.SendMessage(_contentHost.Handle, NativeMethods.WM_SETREDRAW, IntPtr.Zero, IntPtr.Zero);
        }

        _contentHost.SuspendLayout();
        try
        {
            for (int i = 0; i < _pages.Count; i++)
            {
                bool active = i == activeIndex;
                _pages[i].Button.Selected = active;
                _pages[i].Page.Visible = active;
            }
        }
        finally
        {
            _contentHost.ResumeLayout(performLayout: false);
            Panel activePage = _pages[activeIndex].Page;
            Rectangle targetBounds = _contentHost.ClientRectangle;
            if (activePage.Parent == _contentHost &&
                targetBounds.Width > 0 &&
                targetBounds.Height > 0 &&
                (activePage.Bounds != targetBounds || activePage.Tag is not int laidOutW || laidOutW != targetBounds.Width))
            {
                activePage.Tag = targetBounds.Width;
                activePage.Bounds = targetBounds;
                activePage.PerformLayout();
            }

            if (hasRedrawLock)
            {
                _ = NativeMethods.SendMessage(_contentHost.Handle, NativeMethods.WM_SETREDRAW, new IntPtr(1), IntPtr.Zero);
                _contentHost.Invalidate(invalidateChildren: true);
            }
        }

        if (_previewTimer is not null)
        {
            if (activeIndex == ThemesPageIndex && _previewFrames.Count > 1)
            {
                _previewTimer.Start();
            }
            else
            {
                _previewTimer.Stop();
            }
        }

        if (activeIndex == RosterPageIndex)
        {
            RefreshRosterList();
        }
    }

    internal void RefreshRosterList()
    {
        if (_rosterList is null)
        {
            return;
        }

        _loadingRoster = true;
        try
        {
            Penguin? previouslySelected = _rosterList.SelectedItem as Penguin;
            _rosterList.BeginUpdate();
            try
            {
                _rosterList.Items.Clear();
                if (_colonyRoster is null)
                {
                    _rosterSummaryLabel.Text = "Launch WinPenguins overlay to browse and rename live penguins.";
                    SetRosterEditorEnabled(false);
                    return;
                }

                IReadOnlyList<Penguin> penguins = _colonyRoster.GetPenguins();
                int activeCount = 0;
                for (int i = 0; i < penguins.Count; i++)
                {
                    Penguin p = penguins[i];
                    if (p.Active && !p.IsTerminalAnimation)
                    {
                        _rosterList.Items.Add(p);
                        activeCount++;
                    }
                }

                _rosterSummaryLabel.Text = activeCount == 0
                    ? "No active penguins in your colony right now."
                    : $"{activeCount} active penguin{(activeCount == 1 ? string.Empty : "s")} — click any penguin below to rename or customize.";

                if (activeCount > 0)
                {
                    int idx = previouslySelected is not null ? _rosterList.Items.IndexOf(previouslySelected) : -1;
                    _rosterList.SelectedIndex = idx >= 0 ? idx : 0;
                }
            }
            finally
            {
                _rosterList.EndUpdate();
            }
        }
        finally
        {
            _loadingRoster = false;
        }

        LoadSelectedRosterPenguin();
    }

    private void LoadSelectedRosterPenguin()
    {
        if (_loadingRoster)
        {
            return;
        }

        _loadingRoster = true;
        try
        {
            if (_colonyRoster is null || _rosterList.SelectedItem is not Penguin selected)
            {
                _rosterNameBox.Text = string.Empty;
                SetRosterEditorEnabled(false);
                return;
            }

            SetRosterEditorEnabled(true);
            _rosterNameBox.Text = selected.Personality.Name;
            PenguinSubType effectiveRole = selected.SubType == PenguinSubType.Unspecified ? PenguinSubType.Normal : selected.SubType;
            SelectComboValue(_rosterRoleCombo, effectiveRole);
            SelectComboValue(_rosterPersonalityCombo, selected.Personality.Temperament);
        }
        finally
        {
            _loadingRoster = false;
        }
    }

    private void SetRosterEditorEnabled(bool enabled)
    {
        _rosterNameBox.Enabled = enabled;
        _rosterSaveNameBtn.Enabled = enabled;
        _rosterResetNameBtn.Enabled = enabled;
        _rosterRoleCombo.Enabled = enabled;
        _rosterPersonalityCombo.Enabled = enabled;
        _rosterRandomizeBtn.Enabled = enabled;
        _rosterRefreshBtn.Enabled = _colonyRoster is not null;
    }

    private void ApplySelectedRosterName(string? customName)
    {
        if (_colonyRoster is null || _rosterList.SelectedItem is not Penguin selected)
        {
            return;
        }

        _colonyRoster.RenamePenguin(selected, customName);
        LoadSelectedRosterPenguin();
        _rosterList.Invalidate();
    }

    private void OnRosterRoleChanged(object? sender, EventArgs e)
    {
        if (_loadingRoster || _colonyRoster is null || _rosterList.SelectedItem is not Penguin selected)
        {
            return;
        }

        if (_rosterRoleCombo.SelectedItem is ComboItem<PenguinSubType> item)
        {
            _colonyRoster.ChangeRole(selected, item.Value);
            _rosterList.Invalidate();
        }
    }

    private void OnRosterPersonalityChanged(object? sender, EventArgs e)
    {
        if (_loadingRoster || _colonyRoster is null || _rosterList.SelectedItem is not Penguin selected)
        {
            return;
        }

        if (_rosterPersonalityCombo.SelectedItem is ComboItem<PenguinTemperament> item)
        {
            _colonyRoster.ChangeTemperament(selected, item.Value);
            _rosterList.Invalidate();
        }
    }

    private void RandomizeSelectedRosterPenguin()
    {
        if (_colonyRoster is null || _rosterList.SelectedItem is not Penguin selected)
        {
            return;
        }

        _colonyRoster.RandomizePenguin(selected);
        LoadSelectedRosterPenguin();
        _rosterList.Invalidate();
    }

    private void OnRosterDrawItem(object? sender, DrawItemEventArgs e)
    {
        if (e.Index < 0 || e.Index >= _rosterList.Items.Count)
        {
            return;
        }

        if (_rosterList.Items[e.Index] is not Penguin p)
        {
            return;
        }

        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        bool selected = (e.State & DrawItemState.Selected) != DrawItemState.None;

        using (var clearBrush = new SolidBrush(_palette.CardBg))
        {
            g.FillRectangle(clearBrush, e.Bounds);
        }

        if (selected)
        {
            var pill = new RectangleF(e.Bounds.X + 2f, e.Bounds.Y + 2f, Math.Max(4f, e.Bounds.Width - 4f), Math.Max(4f, e.Bounds.Height - 4f));
            using GraphicsPath path = FluentUi.CreateRoundRect(pill, 6f);
            using var selBrush = new SolidBrush(_palette.NavSelected);
            g.FillPath(selBrush, path);
        }

        Color moodColor = p.Mood switch
        {
            >= 35f => Color.FromArgb(245, 86, 134),
            >= 10f => Color.FromArgb(56, 204, 128),
            > -20f => Color.FromArgb(78, 188, 245),
            _ => Color.FromArgb(240, 82, 74)
        };
        using (var dotBrush = new SolidBrush(moodColor))
        {
            g.FillEllipse(dotBrush, e.Bounds.X + 12f, e.Bounds.Y + ((e.Bounds.Height - 8f) / 2f), 8f, 8f);
        }

        string moodText = PenguinPersonality.DescribeMood(p.Mood);
        const int moodWidth = 76;
        var moodRect = new Rectangle(e.Bounds.Right - moodWidth - 10, e.Bounds.Y, moodWidth, e.Bounds.Height);
        TextRenderer.DrawText(
            g,
            moodText,
            _rowDescFont,
            moodRect,
            _palette.TextSecondary,
            TextFormatFlags.Right | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);

        int nameLeft = e.Bounds.X + 28;
        int availWidth = Math.Max(60, moodRect.Left - nameLeft - 8);
        string nameText = p.Personality.Name;
        Size nameSize = TextRenderer.MeasureText(nameText, _rowTitleFont);
        int nameColW = Math.Min(nameSize.Width + 4, Math.Max(80, availWidth / 2));

        var nameRect = new Rectangle(nameLeft, e.Bounds.Y, nameColW, e.Bounds.Height);
        TextRenderer.DrawText(
            g,
            nameText,
            _rowTitleFont,
            nameRect,
            _palette.TextPrimary,
            TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);

        string roleLabel = p.SubType is PenguinSubType.Unspecified or PenguinSubType.Normal
            ? "Classic"
            : p.SubType.ToString();
        string detailText = $"{roleLabel} · {PenguinPersonality.GetTemperamentLabel(p.Personality.Temperament)} & {PenguinPersonality.GetQuirkLabel(p.Personality.Quirk)}";
        var detailRect = new Rectangle(nameRect.Right + 6, e.Bounds.Y, Math.Max(20, moodRect.Left - nameRect.Right - 10), e.Bounds.Height);
        TextRenderer.DrawText(
            g,
            detailText,
            _rowDescFont,
            detailRect,
            _palette.TextSecondary,
            TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);
    }

    private FluentVerticalStack CreatePage(Panel host, string title, string subtitle)
    {
        var scrollHost = new FluentBufferedPanel
        {
            Dock = DockStyle.Fill,
            AutoScroll = true,
            Padding = new Padding(26, 20, 26, 20),
            BackColor = _palette.WindowBg,
            Visible = false
        };
        _windowBgControls.Add(scrollHost);

        var stack = new FluentVerticalStack
        {
            Dock = DockStyle.Top,
            BackColor = _palette.WindowBg
        };
        _windowBgControls.Add(stack);

        var header = new FluentVerticalStack
        {
            Margin = new Padding(0, 0, 0, 12),
            BackColor = _palette.WindowBg
        };
        _windowBgControls.Add(header);
        var titleLbl = new Label
        {
            Text = title,
            Font = _titleFont,
            ForeColor = _palette.TextPrimary,
            UseMnemonic = false,
            AutoSize = true,
            Margin = new Padding(0, 0, 0, 2)
        };
        _primaryLabels.Add(titleLbl);
        header.Controls.Add(titleLbl);

        var subLbl = new Label
        {
            Text = subtitle,
            Font = _rowDescFont,
            ForeColor = _palette.TextSecondary,
            UseMnemonic = false,
            AutoSize = true,
            Margin = new Padding(0)
        };
        _secondaryLabels.Add(subLbl);
        header.Controls.Add(subLbl);

        scrollHost.SuspendLayout();
        stack.SuspendLayout();
        _layoutSuspendStack.Add(scrollHost);
        _layoutSuspendStack.Add(stack);
        stack.Controls.Add(header);
        scrollHost.Controls.Add(stack);
        host.Controls.Add(scrollHost);
        return stack;
    }

    private void AddSectionHeader(FluentVerticalStack page, string title)
    {
        var lbl = new Label
        {
            Text = title,
            Font = _sectionFont,
            ForeColor = _palette.TextPrimary,
            UseMnemonic = false,
            AutoSize = true,
            Margin = new Padding(2, 6, 0, 6)
        };
        _primaryLabels.Add(lbl);
        page.Controls.Add(lbl);
    }

    private FluentVerticalStack AddCard(FluentVerticalStack page)
    {
        var card = new FluentCard(_palette)
        {
            AutoSize = true
        };
        _windowBgControls.Add(card);
        var rows = new FluentVerticalStack
        {
            BackColor = _palette.CardBg
        };
        _cardBgControls.Add(rows);
        rows.SuspendLayout();
        card.SuspendLayout();
        _layoutSuspendStack.Add(card);
        _layoutSuspendStack.Add(rows);
        card.Controls.Add(rows);
        page.Controls.Add(card);
        return rows;
    }

    private void AddDivider(FluentVerticalStack rows)
    {
        var line = new Panel
        {
            Height = 1,
            BackColor = _palette.Divider,
            Margin = new Padding(0, 5, 0, 5)
        };
        _dividerControls.Add(line);
        rows.Controls.Add(line);
    }

    private FluentSettingRowPanel CreateSettingRow(
        string title,
        string subtitle,
        Control? rightControl = null,
        Control? bottomControl = null)
    {
        var rowPanel = new FluentSettingRowPanel(
            _palette,
            title,
            subtitle,
            _rowTitleFont,
            _rowDescFont,
            rightControl,
            bottomControl);
        _cardBgControls.Add(rowPanel);
        _primaryLabels.Add(rowPanel.TitleLabel);
        if (rowPanel.SubtitleLabel is not null)
        {
            _secondaryLabels.Add(rowPanel.SubtitleLabel);
        }

        return rowPanel;
    }

    private (FluentSlider Slider, Label ValueLabel) AddSliderRow(
        FluentVerticalStack rows,
        string title,
        string subtitle,
        int min,
        int max,
        Func<int, string> formatter)
    {
        Size badgeSize = TextRenderer.MeasureText("2000 px", _badgeFont);
        var valueLabel = new Label
        {
            Text = formatter(min),
            Font = _badgeFont,
            ForeColor = _palette.Accent,
            AutoSize = false,
            Size = new Size(Math.Max(72, badgeSize.Width + 10), Math.Max(22, badgeSize.Height + 4)),
            TextAlign = ContentAlignment.MiddleRight,
            Margin = new Padding(8, 2, 0, 0)
        };
        _accentLabels.Add(valueLabel);

        var slider = new FluentSlider(_palette)
        {
            Minimum = min,
            Maximum = max,
            Margin = new Padding(0, 4, 0, 2)
        };
        slider.ValueChanged += (_, _) =>
        {
            valueLabel.Text = formatter(slider.Value);
            ScheduleLiveApply();
        };

        rows.Controls.Add(CreateSettingRow(title, subtitle, rightControl: valueLabel, bottomControl: slider));
        return (slider, valueLabel);
    }

    private FluentToggleSwitch AddToggleRow(FluentVerticalStack rows, string title, string subtitle)
    {
        var toggle = new FluentToggleSwitch(_palette)
        {
            Margin = new Padding(12, 4, 0, 4)
        };
        toggle.CheckedChanged += (_, _) => ScheduleLiveApply();

        FluentSettingRowPanel rowPanel = CreateSettingRow(title, subtitle, rightControl: toggle);

        void ToggleOnLabelClick(object? sender, EventArgs e)
        {
            if (toggle.Enabled)
            {
                toggle.Checked = !toggle.Checked;
            }
        }

        rowPanel.Click += ToggleOnLabelClick;
        rowPanel.TitleLabel.Click += ToggleOnLabelClick;
        if (rowPanel.SubtitleLabel is not null)
        {
            rowPanel.SubtitleLabel.Click += ToggleOnLabelClick;
        }

        rows.Controls.Add(rowPanel);
        return toggle;
    }

    private void AddControlRow(FluentVerticalStack rows, string title, string subtitle, Control rightControl)
    {
        rows.Controls.Add(CreateSettingRow(title, subtitle, rightControl: rightControl));
    }

    private void AddStackedControlRow(FluentVerticalStack rows, string title, string subtitle, Control bottomControl)
    {
        rows.Controls.Add(CreateSettingRow(title, subtitle, bottomControl: bottomControl));
    }

    private ComboBox CreateStyledComboBox(ComboBoxStyle DropDownStyle, int width)
    {
        var combo = new FluentComboBox(_palette)
        {
            DropDownStyle = DropDownStyle,
            Width = width,
            Font = Font
        };
        _styledCombos.Add(combo);
        return combo;
    }

    private FluentButton CreateSecondaryButton(string text, int minWidth) =>
        new(_palette, primary: false)
        {
            Text = text,
            AutoSize = true,
            MinimumSize = new Size(minWidth, 30)
        };

    private FluentButton CreateQuickActionButton(string text, PenguinQuickAction action)
    {
        var btn = new FluentButton(_palette, primary: false)
        {
            Text = text,
            AutoSize = true,
            MinimumSize = new Size(94, 30),
            Margin = new Padding(0, 0, 8, 2),
            Enabled = _quickActionCallback is not null
        };
        btn.Click += (_, _) => _quickActionCallback?.Invoke(action);
        return btn;
    }

    private static Control CreateInlinePair(Control first, Control second)
    {
        var panel = new FlowLayoutPanel
        {
            AutoSize = true,
            FlowDirection = FlowDirection.LeftToRight,
            WrapContents = false,
            Margin = new Padding(0)
        };
        first.Margin = new Padding(0, 2, 8, 0);
        second.Margin = new Padding(0);
        panel.Controls.Add(first);
        panel.Controls.Add(second);
        return panel;
    }

    private static void SelectComboValue<T>(ComboBox combo, T target)
    {
        for (int i = 0; i < combo.Items.Count; i++)
        {
            if (combo.Items[i] is ComboItem<T> item && EqualityComparer<T>.Default.Equals(item.Value, target))
            {
                combo.SelectedIndex = i;
                return;
            }
        }

        if (combo.Items.Count > 0)
        {
            combo.SelectedIndex = 0;
        }
    }

    private sealed record ComboItem<T>(T Value, string Display)
    {
        public override string ToString() => Display;
    }
}
