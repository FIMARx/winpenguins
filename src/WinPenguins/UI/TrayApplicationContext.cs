using System.Diagnostics;
using System.Drawing;
using System.Reflection;
using Microsoft.Win32;
using WinPenguins.Assets;
using WinPenguins.Config;
using WinPenguins.Diagnostics;
using WinPenguins.Engine;
using WinPenguins.Platform;

namespace WinPenguins.UI;

public sealed class TrayApplicationContext : ApplicationContext
{
    private readonly Icon _appIcon;
    private readonly Font _optionsBoldFont;
    private readonly ContextMenuStrip _trayMenu;
    private readonly FluentMenuRenderer _trayMenuRenderer;
    private readonly NotifyIcon _trayIcon;
    private readonly FramePacer _framePacer;
    private readonly WindowTracker _windowTracker;
    private readonly OverlayHost _overlayHost;
    private readonly SoundPlayerService _soundService;
    private readonly AudioMeterMonitor _audioMeter;
    private readonly GlobalHotkeyWindow _hotkeyWindow;
    private readonly System.Windows.Forms.Timer _ambientCheckTimer;
    private readonly CollisionWorld _world;
    private readonly PenguinSimulation _simulation;
    private readonly List<(int X, int Y, long TimestampMs)> _dragSamples = [];

    private readonly ToolStripMenuItem _pauseMenuItem;
    private readonly ToolStripMenuItem _aboveWindowsMenuItem;
    private readonly ToolStripMenuItem _snowMenuItem;
    private readonly ToolStripMenuItem _musicDanceMenuItem;

    private SpriteCatalog _spriteCatalog;
    private AppSettings _settings;
    private IReadOnlyList<double> _cachedMonitorScales = [];
    private IReadOnlySet<string> _ignoredProcesses = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
    private IReadOnlySet<string> _recordingProcesses = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
    private double _activeScale;
    private bool _paused;
    private bool _pausedByUser;
    private bool _pausedByBatterySaver;
    private bool _pausedBySessionLock;
    private bool _pausedByAmbientFocus;
    private bool _exiting;
    private bool _hiddenForFullscreen;
    private bool _screenshotPending;
    private long _lastMonitorCheckTick;
    private Form? _activeDialog;

    private Penguin? _grabbedPenguin;
    private DesktopToy? _grabbedToy;
    private Penguin? _hoveredPenguin;
    private double _hoverDwellSeconds;
    private bool _colonySavedOnExit;
    private ContextMenuStrip? _overlayContextMenu;
    private Point _grabStartPoint;
    private bool _grabMovedSignificantly;

    public TrayApplicationContext()
    {
        _appIcon = LoadEmbeddedIcon();
        _settings = SettingsStore.Load();
        _ignoredProcesses = BuildIgnoredSet(_settings);
        _recordingProcesses = BuildRecordingSet(_settings);
        _soundService = new SoundPlayerService();
        _audioMeter = new AudioMeterMonitor();
        _windowTracker = new WindowTracker();

        _activeScale = ResolveEffectiveScale(_settings);
        _spriteCatalog = SpriteCatalog.LoadTheme(_settings.ThemeName, 1.0);
        _overlayHost = new OverlayHost(_settings, _spriteCatalog);

        _cachedMonitorScales = _overlayHost.GetMonitorDpiScales(_settings);
        _world = new CollisionWorld(GetMonitorBounds(_overlayHost.ActiveScreens), monitorScales: _cachedMonitorScales);
        _simulation = new PenguinSimulation(_world, _activeScale, specs: _spriteCatalog.GetSpecsMap());
        _overlayHost.SetPointHitTest((x, y) =>
            !_paused && !_hiddenForFullscreen && !_exiting && _settings.InteractiveMouse && !IsCursorOverOwnMenuOrDialog() && IsInteractiveTargetAt(x, y));
        _overlayHost.MouseDown += OnOverlayMouseDown;
        _overlayHost.MouseMove += OnOverlayMouseMove;
        _overlayHost.MouseUp += OnOverlayMouseUp;
        _overlayHost.RightClick += OnOverlayRightClick;
        _overlayHost.CaptureLost += OnOverlayCaptureLost;
        _simulation.SoundRequested += kind => _soundService.PlayEvent(kind, _settings);
        if (_settings.EnablePersonalities)
        {
            _simulation.RestoreColony(SettingsStore.LoadColony(), _settings.PenguinCount);
        }
        else
        {
            _simulation.EnsureCount(_settings.PenguinCount);
        }

        _windowTracker.ForegroundOrZOrderChanged += OnForegroundOrZOrderChanged;
        SystemEvents.DisplaySettingsChanged += OnDisplaySettingsChanged;
        SystemEvents.SessionSwitch += OnSessionSwitch;

        _hotkeyWindow = new GlobalHotkeyWindow();
        _hotkeyWindow.HotkeyPressed += TogglePause;
        string? startupHotkeyWarning = null;
        if (!_hotkeyWindow.UpdateBinding(_settings.EnablePauseHotkey, _settings.PauseHotkey, out string? hotkeyErr) &&
            hotkeyErr is not null)
        {
            startupHotkeyWarning = hotkeyErr;
        }

        _ambientCheckTimer = new System.Windows.Forms.Timer { Interval = 2000 };
        _ambientCheckTimer.Tick += (_, _) => UpdateAmbientPauseState();

        _pauseMenuItem = new ToolStripMenuItem("Pause", null, (_, _) => TogglePause());
        _aboveWindowsMenuItem = new ToolStripMenuItem("Walk Above Windows", null, (_, _) => ToggleLayerMode())
        {
            Checked = _settings.LayerMode == OverlayLayerMode.AboveWindows
        };
        _snowMenuItem = new ToolStripMenuItem("Let It Snow", null, (_, _) => ToggleSnow())
        {
            Checked = _settings.EnableSnow
        };
        _musicDanceMenuItem = new ToolStripMenuItem("Dance to Music", null, (_, _) => ToggleMusicDance())
        {
            Checked = _settings.EnableMusicDancing
        };

        var toysMenu = new ToolStripMenuItem("Desktop Toys");
        toysMenu.DropDownItems.Add(new ToolStripMenuItem("Drop Fish Snack", null, (_, _) => SpawnToyInActiveMonitor(ToyKind.Fish)));
        toysMenu.DropDownItems.Add(new ToolStripMenuItem("Drop Trampoline", null, (_, _) => SpawnToyInActiveMonitor(ToyKind.Trampoline)));
        toysMenu.DropDownItems.Add(new ToolStripMenuItem("Spawn Twin Portals", null, (_, _) => _simulation.Toys.SpawnTwinPortals(_world, Random.Shared)));
        toysMenu.DropDownItems.Add(new ToolStripSeparator());
        toysMenu.DropDownItems.Add(new ToolStripMenuItem("Clear All Toys", null, (_, _) => _simulation.Toys.Clear()));

        _trayMenu = new ContextMenuStrip();
        _optionsBoldFont = new Font(_trayMenu.Font, FontStyle.Bold);
        var optionsItem = new ToolStripMenuItem("Options...", null, (_, _) => ShowOptions())
        {
            Font = _optionsBoldFont
        };

        _trayMenu.Items.Add(_pauseMenuItem);
        _trayMenu.Items.Add(_aboveWindowsMenuItem);
        _trayMenu.Items.Add(_snowMenuItem);
        _trayMenu.Items.Add(_musicDanceMenuItem);
        _trayMenu.Items.Add(toysMenu);
        _trayMenu.Items.Add(new ToolStripSeparator());
        _trayMenu.Items.Add(new ToolStripMenuItem("Scatter Penguins", null, (_, _) => _simulation.ScatterAll()));
        _trayMenu.Items.Add(new ToolStripMenuItem("Explode All (Bombers)", null, (_, _) => _simulation.ExplodeAllToBombers()));
        _trayMenu.Items.Add(new ToolStripSeparator());
        _trayMenu.Items.Add(new ToolStripMenuItem("Colony Roster...", null, (_, _) => ShowOptions(initialPage: 1)));
        _trayMenu.Items.Add(optionsItem);
        _trayMenu.Items.Add(new ToolStripMenuItem("Screenshot...", null, (_, _) => ScheduleScreenshot()));
        _trayMenu.Items.Add(new ToolStripMenuItem("About WinPenguins...", null, (_, _) => ShowAbout()));
        _trayMenu.Items.Add(new ToolStripSeparator());
        _trayMenu.Items.Add(new ToolStripMenuItem("Exit", null, (_, _) => BeginExit()));
        _trayMenuRenderer = FluentUi.ApplyContextMenuTheme(_trayMenu, FluentPalette.DetectCurrent());
        _trayMenu.Opening += (_, _) =>
        {
            UpdatePauseMenuAndTooltip();
            FluentUi.RefreshContextMenuTheme(_trayMenu, _trayMenuRenderer, FluentPalette.DetectCurrent());
            UpdateFramePacerRate(menuOpening: true);
        };
        _trayMenu.Closed += (_, _) => UpdateFramePacerRate();

        _trayIcon = new NotifyIcon
        {
            Icon = _appIcon,
            Text = "WinPenguins",
            ContextMenuStrip = _trayMenu,
            Visible = true
        };
        if (startupHotkeyWarning is not null)
        {
            _trayIcon.ShowBalloonTip(4000, "WinPenguins Hotkey", startupHotkeyWarning, ToolTipIcon.Warning);
        }
        _trayIcon.MouseClick += (_, e) =>
        {
            if (e.Button == MouseButtons.Left)
            {
                ShowOptions();
            }
        };

        UpdatePauseMenuAndTooltip();
        _aboveWindowsMenuItem.Checked = _settings.LayerMode == OverlayLayerMode.AboveWindows;
        UpdateAmbientTimerState();
        _framePacer = new FramePacer(_settings.TargetFps, deltaMs => StepAndRender(forceRedraw: false, deltaMs: deltaMs));
        UpdateAmbientPauseState();
        if (!_paused)
        {
            StepAndRender(forceRedraw: true, deltaMs: 8.333);
        }
        _framePacer.SetPaused(_paused);
    }

    private void StepAndRender(bool forceRedraw, double deltaMs)
    {
        long stepStartTimestamp = Stopwatch.GetTimestamp();
        try
        {
            StepAndRenderCore(forceRedraw, deltaMs);
        }
        finally
        {
            double elapsedMs = (Stopwatch.GetTimestamp() - stepStartTimestamp) * 1000.0 / Stopwatch.Frequency;
            DiagnosticsReporter.Default.RecordFrameTiming(elapsedMs);
        }
    }

    private void StepAndRenderCore(bool forceRedraw, double deltaMs)
    {
        long now = Environment.TickCount64;
        if (forceRedraw || (now - _lastMonitorCheckTick) >= 500)
        {
            _lastMonitorCheckTick = now;
            if (!_overlayHost.MatchesMonitorConfig(_settings))
            {
                RebuildMonitors();
                forceRedraw = true;
            }
        }

        WindowSnapshot snapshot = _windowTracker.GetSnapshot(
            _overlayHost.ActiveScreens,
            _settings.IgnoreMaximizedWindows,
            _ignoredProcesses);

        bool shouldHide = _settings.HideInFullscreen && snapshot.FullscreenAppActive && !_exiting;
        if (!IsAnyContextMenuOpen() && shouldHide != _hiddenForFullscreen)
        {
            _hiddenForFullscreen = shouldHide;
            _overlayHost.SetVisible(!shouldHide && !_paused);
            if (!shouldHide && !_paused)
            {
                forceRedraw = true;
            }
        }

        if (_hiddenForFullscreen || _paused)
        {
            return;
        }

        _world.Update(GetMonitorBounds(_overlayHost.ActiveScreens), snapshot.SolidWindows, _cachedMonitorScales);

        Point? cursor = null;
        bool trackCursor = _settings.CursorAvoidance ||
            (_settings.InteractiveMouse && (_settings.CursorPerch || _settings.EnablePersonalities));
        if (trackCursor &&
            !IsCursorOverOwnMenuOrDialog() &&
            NativeMethods.GetCursorPos(out NativeMethods.POINT pt))
        {
            cursor = new Point(pt.X, pt.Y);
        }

        if (_exiting)
        {
            if (deltaMs > 0)
            {
                StepExiting(deltaMs, cursor);
            }
            else
            {
                _overlayHost.RenderAll(_simulation.Penguins, _settings.Opacity, forceRedraw: true, _simulation.Toys.Toys, _simulation.Snow);
            }
            return;
        }

        if (deltaMs > 0)
        {
            float audioPeak = _audioMeter.SamplePeak(_settings.EnableMusicDancing);
            _simulation.Step(_settings, deltaMs, cursor, audioPeak);
            _ = ClearEscapedGrabIfNeeded();
        }

        _overlayHost.EnsureDesktopZOrderIfNeeded();
        bool hoverEnabled = _settings.InteractiveMouse && !IsCursorOverOwnMenuOrDialog();
        _overlayHost.UpdateInteractiveHover(
            hoverEnabled,
            _grabbedPenguin is not null || _grabbedToy is not null,
            IsInteractiveTargetAt);
        HoverBadge? hoverBadge = ComputeHoverBadge(cursor, deltaMs);
        _overlayHost.RenderAll(_simulation.Penguins, _settings.Opacity, forceRedraw, _simulation.Toys.Toys, _simulation.Snow, hoverBadge);
    }

    private HoverBadge? ComputeHoverBadge(Point? cursor, double deltaMs)
    {
        if (!_settings.EnablePersonalities ||
            !_settings.ShowHoverNameTags ||
            !_settings.InteractiveMouse ||
            _grabbedPenguin is not null ||
            _grabbedToy is not null ||
            !cursor.HasValue ||
            IsCursorOverOwnMenuOrDialog())
        {
            _hoveredPenguin = null;
            _hoverDwellSeconds = 0;
            return null;
        }

        Penguin? hit = _simulation.HitTest(cursor.Value.X, cursor.Value.Y);
        if (hit is null || !hit.Active || hit.IsTerminalAnimation)
        {
            _hoveredPenguin = null;
            _hoverDwellSeconds = 0;
            return null;
        }

        if (ReferenceEquals(hit, _hoveredPenguin))
        {
            _hoverDwellSeconds += Math.Max(0, deltaMs / 1000.0);
        }
        else
        {
            _hoveredPenguin = hit;
            _hoverDwellSeconds = 0;
            return null;
        }

        const double showDelaySeconds = 0.35;
        if (_hoverDwellSeconds < showDelaySeconds)
        {
            return null;
        }

        double fade = Math.Min(1.0, (_hoverDwellSeconds - showDelaySeconds) / 0.16);
        byte alpha = (byte)Math.Clamp((int)Math.Round(fade * 255.0), 0, 255);
        int anchorX = (int)Math.Round(hit.VisualX + (hit.Width * 0.5));
        int emoteLift = hit.Emote != PenguinEmote.None ? 20 : 6;
        int anchorTopY = (int)Math.Round(hit.VisualY) - emoteLift;
        return new HoverBadge(anchorX, anchorTopY, hit.Personality.FormatHoverLabel(), hit.Mood, alpha);
    }

    private void SaveColonySnapshot()
    {
        if (!_settings.EnablePersonalities)
        {
            return;
        }

        IReadOnlyList<SavedPenguinProfile> snapshot = _simulation.CaptureColonySnapshot();
        if (snapshot.Count > 0)
        {
            SettingsStore.SaveColony(snapshot);
        }
    }

    private void StepExiting(double deltaMs, Point? cursor)
    {
        var exitingSettings = _settings.Clone();
        exitingSettings.PenguinCount = 0;
        _simulation.Step(exitingSettings, deltaMs, cursor);
        _overlayHost.RenderAll(_simulation.Penguins, _settings.Opacity, forceRedraw: true, _simulation.Toys.Toys, _simulation.Snow);

        if (_simulation.Penguins.Count == 0)
        {
            ExitThread();
        }
    }

    private void TogglePause()
    {
        _pausedByUser = !_pausedByUser;
        ApplyPausedState();
    }

    private void OnSessionSwitch(object? sender, SessionSwitchEventArgs e)
    {
        if (e.Reason == SessionSwitchReason.SessionLock)
        {
            _pausedBySessionLock = true;
            ApplyPausedState();
        }
        else if (e.Reason == SessionSwitchReason.SessionUnlock)
        {
            _pausedBySessionLock = false;
            ApplyPausedState();
        }
    }

    private void UpdateAmbientPauseState()
    {
        bool batteryActive = _settings.PauseOnBatterySaver && PowerMonitor.IsBatterySaverActive();
        bool focusActive = (_settings.PauseOnPresentationOrFocus && FocusAndRecordingMonitor.IsPresentationOrFocusBusy()) ||
                           (_settings.PauseWhenRecording && FocusAndRecordingMonitor.IsAnyProcessRunning(_recordingProcesses));

        if (batteryActive != _pausedByBatterySaver || focusActive != _pausedByAmbientFocus)
        {
            _pausedByBatterySaver = batteryActive;
            _pausedByAmbientFocus = focusActive;
            ApplyPausedState();
        }
    }

    private void UpdateAmbientTimerState()
    {
        _ambientCheckTimer.Enabled = _settings.PauseOnBatterySaver ||
            _settings.PauseOnPresentationOrFocus ||
            _settings.PauseWhenRecording;
    }

    private void ApplyPausedState()
    {
        bool effectivelyPaused = _pausedByUser || _pausedByBatterySaver || _pausedBySessionLock || _pausedByAmbientFocus;
        UpdatePauseMenuAndTooltip();

        if (effectivelyPaused == _paused)
        {
            return;
        }

        _paused = effectivelyPaused;
        if (_paused)
        {
            if (_grabbedPenguin is not null)
            {
                _simulation.ReleaseGrab(_grabbedPenguin, 0, 0, wasClick: false);
                _grabbedPenguin = null;
                _dragSamples.Clear();
            }

            if (_grabbedToy is not null)
            {
                _simulation.ReleaseToyGrab(_grabbedToy);
                _grabbedToy = null;
            }
        }

        _overlayHost.SetVisible(!_paused && !_hiddenForFullscreen);
        _framePacer.SetPaused(_paused);
        if (!_paused)
        {
            StepAndRender(forceRedraw: true, deltaMs: 0);
        }
    }

    private void UpdatePauseMenuAndTooltip()
    {
        string baseLabel = _pausedByUser ? "Resume" : "Pause";
        _pauseMenuItem.Text = _settings.EnablePauseHotkey && !string.IsNullOrWhiteSpace(_settings.PauseHotkey)
            ? $"{baseLabel} ({_settings.PauseHotkey})"
            : baseLabel;

        _trayIcon.Text = (_pausedByUser, _pausedBySessionLock, _pausedByBatterySaver, _pausedByAmbientFocus) switch
        {
            (true, _, _, _) => "WinPenguins (Paused)",
            (false, true, _, _) => "WinPenguins (Sleeping - Session Locked)",
            (false, false, true, _) => "WinPenguins (Paused - Battery Saver)",
            (false, false, false, true) => "WinPenguins (Paused - Focus / Recording)",
            _ => "WinPenguins"
        };
    }

    private void ToggleLayerMode()
    {
        AppSettings next = _settings.Clone();
        next.LayerMode = next.LayerMode == OverlayLayerMode.AboveWindows
            ? OverlayLayerMode.DesktopOnly
            : OverlayLayerMode.AboveWindows;
        ApplySettings(next);
        SettingsStore.Save(_settings);
    }

    private void ToggleSnow()
    {
        AppSettings next = _settings.Clone();
        next.EnableSnow = !next.EnableSnow;
        ApplySettings(next);
        SettingsStore.Save(_settings);
    }

    private void ToggleMusicDance()
    {
        AppSettings next = _settings.Clone();
        next.EnableMusicDancing = !next.EnableMusicDancing;
        ApplySettings(next);
        SettingsStore.Save(_settings);
    }

    private void SpawnToyInActiveMonitor(ToyKind kind)
    {
        IReadOnlyList<Screen> screens = _overlayHost.ActiveScreens;
        Screen target = screens.Count > 0 ? screens[0] : (Screen.PrimaryScreen ?? Screen.AllScreens[0]);
        if (NativeMethods.GetCursorPos(out NativeMethods.POINT pt))
        {
            Screen cursorScreen = Screen.FromPoint(new Point(pt.X, pt.Y));
            for (int i = 0; i < screens.Count; i++)
            {
                if (string.Equals(screens[i].DeviceName, cursorScreen.DeviceName, StringComparison.OrdinalIgnoreCase))
                {
                    target = screens[i];
                    break;
                }
            }
        }

        Rectangle area = target.WorkingArea;
        int offset = Math.Clamp(area.Width / 4, 40, 200);
        int spawnX = area.Left + (area.Width / 2) + Random.Shared.Next(-offset, offset + 1);
        int spawnY = area.Top + Math.Max(40, area.Height / 4);
        double scale = _world.GetScaleAt(spawnX, spawnY, _activeScale);
        _ = SpawnSafeToy(_simulation, _world, kind, spawnX, spawnY, scale);
    }

    private void ShowOptions(int initialPage = 0)
    {
        if (_activeDialog != null)
        {
            _activeDialog.Activate();
            return;
        }

        using var dlg = new OptionsForm(
            _appIcon,
            _settings,
            _soundService,
            ApplySettings,
            ExecuteQuickAction,
            CreateColonyRosterHost(),
            initialPage);
        FluentUi.KeepAboveOverlayWhileActive(dlg, () => _settings.LayerMode == OverlayLayerMode.AboveWindows);
        _activeDialog = dlg;
        UpdateFramePacerRate();
        try
        {
            if (dlg.ShowDialog() == DialogResult.OK)
            {
                SettingsStore.Save(_settings);
            }
        }
        finally
        {
            _activeDialog = null;
            UpdateFramePacerRate();
        }
    }

    private ColonyRosterHost CreateColonyRosterHost() => new(
        () => _simulation.Penguins,
        ApplyPenguinRename,
        ApplyPenguinRole,
        ApplyPenguinTemperament,
        ApplyPenguinRandomize);

    private void ApplyPenguinRename(Penguin target, string? customName)
    {
        target.SetPersonality(target.Personality.WithCustomName(customName), resetMood: false);
        target.TriggerSquash(0.86f, 1.20f);
        target.TriggerEmote(PenguinEmote.Heart, 1.3);
        SaveColonySnapshot();
        StepAndRender(forceRedraw: true, deltaMs: 0);
    }

    private void ApplyPenguinRole(Penguin target, PenguinSubType role)
    {
        target.SetSubType(role, _world);
        target.TriggerSquash(0.84f, 1.24f);
        target.TriggerEmote(role == PenguinSubType.Sleepy ? PenguinEmote.Sleep : PenguinEmote.Heart, 1.4);
        SaveColonySnapshot();
        StepAndRender(forceRedraw: true, deltaMs: 0);
    }

    private void ApplyPenguinTemperament(Penguin target, PenguinTemperament temperament)
    {
        target.SetPersonality(target.Personality.WithTemperament(temperament), resetMood: true);
        target.TriggerSquash(0.84f, 1.24f);
        target.TriggerEmote(GetTemperamentPreviewEmote(temperament), 1.4);
        SaveColonySnapshot();
        StepAndRender(forceRedraw: true, deltaMs: 0);
    }

    private void ApplyPenguinRandomize(Penguin target)
    {
        _simulation.RerollPersonality(target);
        target.TriggerSquash(0.84f, 1.24f);
        target.TriggerEmote(PenguinEmote.Sparkle, 1.4);
        SaveColonySnapshot();
        StepAndRender(forceRedraw: true, deltaMs: 0);
    }

    private void ShowRenamePenguinDialog(Penguin target)
    {
        if (_activeDialog != null)
        {
            _activeDialog.Activate();
            return;
        }

        using var dlg = new RenamePenguinDialog(_appIcon, target.Personality);
        FluentUi.KeepAboveOverlayWhileActive(dlg, () => _settings.LayerMode == OverlayLayerMode.AboveWindows);
        _activeDialog = dlg;
        UpdateFramePacerRate();
        try
        {
            if (dlg.ShowDialog() == DialogResult.OK)
            {
                ApplyPenguinRename(target, dlg.EnteredName);
            }
        }
        finally
        {
            _activeDialog = null;
            UpdateFramePacerRate();
        }
    }

    private void ExecuteQuickAction(PenguinQuickAction action)
    {
        switch (action)
        {
            case PenguinQuickAction.SpawnFish:
                SpawnToyInActiveMonitor(ToyKind.Fish);
                break;
            case PenguinQuickAction.SpawnTrampoline:
                SpawnToyInActiveMonitor(ToyKind.Trampoline);
                break;
            case PenguinQuickAction.SpawnPortals:
                _simulation.Toys.SpawnTwinPortals(_world, Random.Shared);
                break;
            case PenguinQuickAction.ClearToys:
                _simulation.Toys.Clear();
                break;
            case PenguinQuickAction.Scatter:
                _simulation.ScatterAll();
                break;
        }
    }

    private void ShowAbout()
    {
        if (_activeDialog != null)
        {
            _activeDialog.Activate();
            return;
        }

        string stats = $"Active penguins: {_simulation.Penguins.Count} · Fish eaten: {_simulation.FishEatenCount} · Trampoline bounces: {_simulation.TrampolineBouncesCount} · Portal jumps: {_simulation.PortalJumpsCount}";
        using var dlg = new AboutForm(_appIcon, stats);
        FluentUi.KeepAboveOverlayWhileActive(dlg, () => _settings.LayerMode == OverlayLayerMode.AboveWindows);
        _activeDialog = dlg;
        UpdateFramePacerRate();
        try
        {
            dlg.ShowDialog();
        }
        finally
        {
            _activeDialog = null;
            UpdateFramePacerRate();
        }
    }

    private void UpdateFramePacerRate(bool menuOpening = false)
    {
        bool throttleForUi = menuOpening || _activeDialog != null || IsAnyContextMenuOpen();
        _framePacer?.SetTargetFps(throttleForUi ? Math.Min(_settings.TargetFps, 60) : _settings.TargetFps);
    }

    private void ScheduleScreenshot()
    {
        if (_activeDialog != null || _screenshotPending)
        {
            _activeDialog?.Activate();
            return;
        }

        _screenshotPending = true;
        var delayTimer = new System.Windows.Forms.Timer { Interval = 200 };
        delayTimer.Tick += (_, _) =>
        {
            delayTimer.Stop();
            delayTimer.Dispose();
            _screenshotPending = false;
            StepAndRender(forceRedraw: true, deltaMs: 0);
            ScreenCaptureService.CaptureAndSaveInteractive();
        };
        delayTimer.Start();
    }

    private void ApplySettings(AppSettings updated)
    {
        updated.Normalize();
        bool monitorChange = updated.PrimaryMonitorOnly != _settings.PrimaryMonitorOnly;
        bool layerChange = updated.LayerMode != _settings.LayerMode;
        bool ignoreMaxChange = updated.IgnoreMaximizedWindows != _settings.IgnoreMaximizedWindows;
        bool ignoredProcChange = !string.Equals(updated.IgnoredProcesses, _settings.IgnoredProcesses, StringComparison.OrdinalIgnoreCase);
        bool recordingProcChange = !string.Equals(updated.RecordingProcesses, _settings.RecordingProcesses, StringComparison.OrdinalIgnoreCase);
        bool themeChange = !string.Equals(updated.ThemeName, _settings.ThemeName, StringComparison.OrdinalIgnoreCase);
        bool scaleChange = updated.ScaleMode != _settings.ScaleMode;
        bool hotkeyChange = updated.EnablePauseHotkey != _settings.EnablePauseHotkey ||
            !string.Equals(updated.PauseHotkey, _settings.PauseHotkey, StringComparison.OrdinalIgnoreCase);

        _settings = updated;
        UpdateFramePacerRate();

        if (recordingProcChange)
        {
            _recordingProcesses = BuildRecordingSet(_settings);
        }

        if (!_settings.EnableSnow)
        {
            _simulation.Snow.Clear();
        }

        if (ignoredProcChange)
        {
            _ignoredProcesses = BuildIgnoredSet(_settings);
            _windowTracker.MarkDirty(urgent: true);
        }
        else if (ignoreMaxChange)
        {
            _windowTracker.MarkDirty(urgent: true);
        }

        if (themeChange)
        {
            SpriteCatalog nextCatalog = SpriteCatalog.LoadTheme(_settings.ThemeName, 1.0);
            _overlayHost.ReloadCatalog(nextCatalog);
            _simulation.UpdateSpecs(nextCatalog.GetSpecsMap());
            _spriteCatalog = nextCatalog;
        }

        if (monitorChange)
        {
            _overlayHost.Rebuild(_settings);
            _cachedMonitorScales = _overlayHost.GetMonitorDpiScales(_settings);
            _world.Update(GetMonitorBounds(_overlayHost.ActiveScreens), _world.Windows, _cachedMonitorScales);
        }
        else
        {
            if (scaleChange)
            {
                _cachedMonitorScales = _overlayHost.GetMonitorDpiScales(_settings);
                _world.Update(GetMonitorBounds(_overlayHost.ActiveScreens), _world.Windows, _cachedMonitorScales);
            }

            if (layerChange)
            {
                _overlayHost.ApplyLayerMode(_settings.LayerMode);
            }
        }

        if ((layerChange || monitorChange) &&
            _activeDialog is { Visible: true, IsDisposed: false } dlg &&
            NativeMethods.GetForegroundWindow() == dlg.Handle)
        {
            dlg.TopMost = _settings.LayerMode == OverlayLayerMode.AboveWindows;
        }

        double newScale = ResolveEffectiveScale(_settings);
        if (Math.Abs(newScale - _activeScale) > 0.001 || (scaleChange && _settings.ScaleMode != SpriteScaleMode.Auto))
        {
            _activeScale = newScale;
            _simulation.SetScale(_activeScale);
        }

        if (hotkeyChange)
        {
            if (!_hotkeyWindow.UpdateBinding(_settings.EnablePauseHotkey, _settings.PauseHotkey, out string? err) &&
                err is not null)
            {
                _trayIcon.ShowBalloonTip(3500, "WinPenguins Hotkey", err, ToolTipIcon.Warning);
            }
        }

        UpdatePauseMenuAndTooltip();
        _aboveWindowsMenuItem.Checked = _settings.LayerMode == OverlayLayerMode.AboveWindows;
        _snowMenuItem.Checked = _settings.EnableSnow;
        _musicDanceMenuItem.Checked = _settings.EnableMusicDancing;
        UpdateAmbientTimerState();
        UpdateAmbientPauseState();

        _simulation.EnsureCount(_settings.PenguinCount);
        SaveColonySnapshot();
        StepAndRender(forceRedraw: true, deltaMs: 0);
    }

    private void RebuildMonitors()
    {
        _overlayHost.Rebuild(_settings);
        _cachedMonitorScales = _overlayHost.GetMonitorDpiScales(_settings);
        _world.Update(GetMonitorBounds(_overlayHost.ActiveScreens), _world.Windows, _cachedMonitorScales);

        double newScale = ResolveEffectiveScale(_settings);
        if (Math.Abs(newScale - _activeScale) > 0.001)
        {
            _activeScale = newScale;
            _simulation.SetScale(_activeScale);
            StepAndRender(forceRedraw: true, deltaMs: 0);
        }
    }

    private void BeginExit()
    {
        if (!_colonySavedOnExit)
        {
            SaveColonySnapshot();
            _colonySavedOnExit = true;
        }

        if (_exiting || _paused || _hiddenForFullscreen || _simulation.Penguins.Count == 0)
        {
            ExitThread();
            return;
        }

        _exiting = true;
        _simulation.ExplodeAllToBombers();
    }

    private void OnForegroundOrZOrderChanged()
    {
        if (_settings.LayerMode == OverlayLayerMode.DesktopOnly)
        {
            _overlayHost.MarkDesktopZOrderDirty();
            _overlayHost.EnsureDesktopZOrderIfNeeded();
        }
    }

    private void OnDisplaySettingsChanged(object? sender, EventArgs e)
    {
        _windowTracker.MarkDirty(urgent: true);
        RebuildMonitors();
    }

    private bool IsAnyContextMenuOpen() =>
        _trayMenu.Visible || (_overlayContextMenu is { Visible: true });

    private bool IsCursorOverOwnMenuOrDialog()
    {
        if (IsAnyContextMenuOpen())
        {
            return true;
        }

        if (_activeDialog is { Visible: true, IsDisposed: false } &&
            NativeMethods.GetForegroundWindow() == _activeDialog.Handle &&
            NativeMethods.GetCursorPos(out NativeMethods.POINT pt))
        {
            return _activeDialog.Bounds.Contains(pt.X, pt.Y);
        }

        return false;
    }

    private bool IsInteractiveTargetAt(int screenX, int screenY) =>
        _simulation.HitTestToy(screenX, screenY) is not null ||
        _simulation.HitTest(screenX, screenY) is not null;

    private void OnOverlayMouseDown(int screenX, int screenY)
    {
        if (!_settings.InteractiveMouse || _paused || _hiddenForFullscreen || _exiting)
        {
            return;
        }

        DesktopToy? toyHit = _simulation.HitTestToy(screenX, screenY);
        if (toyHit is not null)
        {
            _grabbedToy = toyHit;
            _grabStartPoint = new Point(screenX, screenY);
            _grabMovedSignificantly = false;
            _simulation.BeginToyGrab(toyHit);
            _simulation.MoveToyGrab(toyHit, screenX, screenY);
            StepAndRender(forceRedraw: true, deltaMs: 0);
            return;
        }

        Penguin? hit = _simulation.HitTest(screenX, screenY);
        if (hit is null)
        {
            return;
        }

        if (Control.ModifierKeys.HasFlag(Keys.Shift))
        {
            double fishScale = _world.GetScaleAt(screenX, screenY, _activeScale);
            _simulation.Toys.SpawnToy(ToyKind.Fish, screenX - 12, Math.Max(0, screenY - 24), fishScale);
            hit.TriggerEmote(PenguinEmote.Heart, 1.4);
            StepAndRender(forceRedraw: true, deltaMs: 0);
            return;
        }

        _grabbedPenguin = hit;
        _grabStartPoint = new Point(screenX, screenY);
        _grabMovedSignificantly = false;
        _dragSamples.Clear();
        _dragSamples.Add((screenX, screenY, Stopwatch.GetTimestamp() * 1000L / Stopwatch.Frequency));
        _simulation.BeginGrab(hit);
    }

    private void OnOverlayMouseMove(int screenX, int screenY)
    {
        if (_grabbedToy is not null)
        {
            if (Math.Abs(screenX - _grabStartPoint.X) > 4 || Math.Abs(screenY - _grabStartPoint.Y) > 4)
            {
                _grabMovedSignificantly = true;
            }

            _simulation.MoveToyGrab(_grabbedToy, screenX, screenY);
            StepAndRender(forceRedraw: true, deltaMs: 0);
            return;
        }

        if (_grabbedPenguin is null || ClearEscapedGrabIfNeeded())
        {
            return;
        }

        if (Math.Abs(screenX - _grabStartPoint.X) > 4 || Math.Abs(screenY - _grabStartPoint.Y) > 4)
        {
            _grabMovedSignificantly = true;
        }

        long nowMs = Stopwatch.GetTimestamp() * 1000L / Stopwatch.Frequency;
        _dragSamples.Add((screenX, screenY, nowMs));
        if (_dragSamples.Count > 8)
        {
            _dragSamples.RemoveAt(0);
        }

        _simulation.MoveGrab(_grabbedPenguin, screenX, screenY);
        StepAndRender(forceRedraw: true, deltaMs: 0);
    }

    private void OnOverlayMouseUp(int screenX, int screenY)
    {
        if (_grabbedToy is not null)
        {
            DesktopToy releasedToy = _grabbedToy;
            _grabbedToy = null;
            _simulation.ReleaseToyGrab(releasedToy);
            _overlayHost.UpdateInteractiveHover(_settings.InteractiveMouse, isDragging: false, IsInteractiveTargetAt);
            StepAndRender(forceRedraw: true, deltaMs: 0);
            return;
        }

        if (_grabbedPenguin is null || ClearEscapedGrabIfNeeded())
        {
            return;
        }

        Penguin released = _grabbedPenguin;
        _grabbedPenguin = null;

        long nowMs = Stopwatch.GetTimestamp() * 1000L / Stopwatch.Frequency;
        _dragSamples.Add((screenX, screenY, nowMs));

        bool wasClick = !_grabMovedSignificantly;
        (double vx, double vy) = ComputeThrowVelocity(_dragSamples, nowMs);
        _dragSamples.Clear();

        _simulation.ReleaseGrab(released, vx, vy, wasClick);
        _overlayHost.UpdateInteractiveHover(
            _settings.InteractiveMouse,
            isDragging: false,
            IsInteractiveTargetAt);
        StepAndRender(forceRedraw: true, deltaMs: 0);
    }

    private void OnOverlayRightClick(int screenX, int screenY)
    {
        if (!_settings.InteractiveMouse || _paused || _hiddenForFullscreen || _exiting)
        {
            return;
        }

        DesktopToy? toyHit = _simulation.HitTestToy(screenX, screenY);
        if (toyHit is not null)
        {
            ShowOverlayContextMenu(
                BuildOverlayToyMenu(toyHit, _simulation, () => StepAndRender(forceRedraw: true, deltaMs: 0)),
                screenX,
                screenY);
            return;
        }

        Penguin? hit = _simulation.HitTest(screenX, screenY);
        if (hit is null)
        {
            return;
        }

        double scale = _world.GetScaleAt(screenX, screenY, _activeScale);
        ShowOverlayContextMenu(
            BuildOverlayPenguinMenu(
                hit,
                screenX,
                screenY,
                scale,
                _simulation,
                _world,
                () => StepAndRender(forceRedraw: true, deltaMs: 0),
                () => ShowOptions(),
                SaveColonySnapshot,
                ShowRenamePenguinDialog),
            screenX,
            screenY);
    }

    private void ShowOverlayContextMenu(ContextMenuStrip menu, int screenX, int screenY)
    {
        _overlayContextMenu?.Dispose();
        _overlayContextMenu = menu;
        _overlayContextMenu.Closed += (_, _) => UpdateFramePacerRate();
        UpdateFramePacerRate(menuOpening: true);
        _overlayContextMenu.Show(screenX, screenY);
    }

    internal static ContextMenuStrip BuildOverlayToyMenu(
        DesktopToy toyHit,
        PenguinSimulation simulation,
        Action redraw)
    {
        var menu = new ContextMenuStrip();
        menu.Items.Add(new ToolStripMenuItem("Remove This Toy", null, (_, _) =>
        {
            simulation.RemoveToy(toyHit);
            redraw();
        }));
        menu.Items.Add(new ToolStripMenuItem("Clear All Toys", null, (_, _) =>
        {
            simulation.Toys.Clear();
            redraw();
        }));
        _ = FluentUi.ApplyContextMenuTheme(menu, FluentPalette.DetectCurrent());
        return menu;
    }

    internal static DesktopToy SpawnSafeToy(
        PenguinSimulation simulation,
        CollisionWorld world,
        ToyKind kind,
        int targetX,
        int targetY,
        double scale)
    {
        (int w, int h) = DesktopToy.GetDimensions(kind, scale);
        var candidate = new Rectangle(targetX, targetY, w, h);
        bool allowWindowOverlap = kind is ToyKind.PortalA or ToyKind.PortalB;
        Point safe = !allowWindowOverlap && world.TrySurfaceFromOverlappingWindows(candidate, out Point surfaced)
            ? surfaced
            : world.ClampInsideDesktop(candidate);
        return simulation.Toys.SpawnToy(kind, safe.X, safe.Y, scale);
    }

    internal static ContextMenuStrip BuildOverlayPenguinMenu(
        Penguin hit,
        int screenX,
        int screenY,
        double scale,
        PenguinSimulation simulation,
        CollisionWorld world,
        Action redraw,
        Action openOptions,
        Action? onColonyMutated = null,
        Action<Penguin>? renamePenguin = null)
    {
        var menu = new ContextMenuStrip();
        menu.Items.Add(new ToolStripMenuItem(hit.Personality.FormatMenuHeader(hit.Mood))
        {
            Enabled = false
        });
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(new ToolStripMenuItem("Feed Fish Here", null, (_, _) =>
        {
            (int fishW, int fishH) = DesktopToy.GetDimensions(ToyKind.Fish, scale);
            _ = SpawnSafeToy(simulation, world, ToyKind.Fish, screenX - (fishW / 2), screenY - fishH - 10, scale);
            redraw();
        }));
        menu.Items.Add(new ToolStripMenuItem("Drop Trampoline Here", null, (_, _) =>
        {
            (int trampW, int trampH) = DesktopToy.GetDimensions(ToyKind.Trampoline, scale);
            _ = SpawnSafeToy(simulation, world, ToyKind.Trampoline, screenX - (trampW / 2), screenY - trampH, scale);
            redraw();
        }));

        var roleMenu = new ToolStripMenuItem("Change Role");
        foreach ((PenguinSubType role, string label) in new[]
        {
            (PenguinSubType.Normal, "Normal (Classic)"),
            (PenguinSubType.Baby, "Baby Pingu"),
            (PenguinSubType.King, "King Penguin"),
            (PenguinSubType.Chef, "Chef Penguin"),
            (PenguinSubType.DJ, "Party DJ"),
            (PenguinSubType.Jetpack, "Jetpack Acrobat"),
            (PenguinSubType.Sleepy, "Sleepyhead"),
            (PenguinSubType.Santa, "Santa Penguin")
        })
        {
            PenguinSubType r = role;
            var item = new ToolStripMenuItem(label, null, (_, _) =>
            {
                hit.SetSubType(r, world);
                hit.TriggerSquash(0.84f, 1.24f);
                hit.TriggerEmote(r == PenguinSubType.Sleepy ? PenguinEmote.Sleep : PenguinEmote.Heart, 1.4);
                onColonyMutated?.Invoke();
                redraw();
            })
            {
                Checked = hit.SubType == role
            };
            roleMenu.DropDownItems.Add(item);
        }

        menu.Items.Add(roleMenu);

        var personalityMenu = new ToolStripMenuItem("Change Personality");
        foreach (PenguinTemperament temperament in Enum.GetValues<PenguinTemperament>())
        {
            PenguinTemperament chosen = temperament;
            var item = new ToolStripMenuItem(PenguinPersonality.GetTemperamentLabel(chosen), null, (_, _) =>
            {
                hit.SetPersonality(hit.Personality.WithTemperament(chosen), resetMood: true);
                hit.TriggerSquash(0.84f, 1.24f);
                hit.TriggerEmote(GetTemperamentPreviewEmote(chosen), 1.4);
                onColonyMutated?.Invoke();
                redraw();
            })
            {
                Checked = hit.Personality.Temperament == chosen
            };
            personalityMenu.DropDownItems.Add(item);
        }
        personalityMenu.DropDownItems.Add(new ToolStripSeparator());
        personalityMenu.DropDownItems.Add(new ToolStripMenuItem("Randomize Character", null, (_, _) =>
        {
            simulation.RerollPersonality(hit);
            hit.TriggerSquash(0.84f, 1.24f);
            hit.TriggerEmote(PenguinEmote.Sparkle, 1.4);
            onColonyMutated?.Invoke();
            redraw();
        }));
        menu.Items.Add(personalityMenu);
        if (renamePenguin is not null)
        {
            menu.Items.Add(new ToolStripMenuItem("Rename Penguin...", null, (_, _) => renamePenguin(hit)));
        }

        menu.Items.Add(new ToolStripMenuItem("Explode This Penguin", null, (_, _) => hit.TriggerBomber()));
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(new ToolStripMenuItem("Scatter All", null, (_, _) => simulation.ScatterAll()));
        menu.Items.Add(new ToolStripMenuItem("Options...", null, (_, _) => openOptions()));
        _ = FluentUi.ApplyContextMenuTheme(menu, FluentPalette.DetectCurrent());
        return menu;
    }

    private static PenguinEmote GetTemperamentPreviewEmote(PenguinTemperament temperament) => temperament switch
    {
        PenguinTemperament.Cuddly => PenguinEmote.Heart,
        PenguinTemperament.Grumpy => PenguinEmote.Angry,
        PenguinTemperament.Shy => PenguinEmote.Alert,
        PenguinTemperament.Chill => PenguinEmote.Sleep,
        PenguinTemperament.Curious => PenguinEmote.Curious,
        _ => PenguinEmote.Sparkle
    };

    private bool ClearEscapedGrabIfNeeded()
    {
        if (_grabbedPenguin is null || _grabbedPenguin.IsGrabbed)
        {
            return false;
        }

        _grabbedPenguin = null;
        _dragSamples.Clear();
        _overlayHost.CancelMouseCapture();
        return true;
    }

    private void OnOverlayCaptureLost()
    {
        if (_grabbedToy is not null)
        {
            DesktopToy releasedToy = _grabbedToy;
            _grabbedToy = null;
            _simulation.ReleaseToyGrab(releasedToy);
        }

        if (_grabbedPenguin is null || ClearEscapedGrabIfNeeded())
        {
            return;
        }

        Penguin released = _grabbedPenguin;
        _grabbedPenguin = null;
        _dragSamples.Clear();
        _simulation.ReleaseGrab(released, 0, 0, wasClick: false);
    }

    private static (double Vx, double Vy) ComputeThrowVelocity(
        List<(int X, int Y, long TimestampMs)> samples,
        long nowMs)
    {
        if (samples.Count < 2)
        {
            return (0, 0);
        }

        (int x1, int y1, long t1) = samples[^1];
        (int x0, int y0, long t0) = samples[0];

        // Prefer samples within the last ~100ms for responsive throw velocity.
        for (int i = samples.Count - 2; i >= 0; i--)
        {
            if (nowMs - samples[i].TimestampMs <= 110)
            {
                x0 = samples[i].X;
                y0 = samples[i].Y;
                t0 = samples[i].TimestampMs;
            }
            else
            {
                break;
            }
        }

        long dt = Math.Max(8, t1 - t0);
        return ((x1 - x0) * 1000.0 / dt, (y1 - y0) * 1000.0 / dt);
    }

    private static HashSet<string> BuildIgnoredSet(AppSettings settings) =>
        new(settings.ParseIgnoredProcessNames(), StringComparer.OrdinalIgnoreCase);

    private static HashSet<string> BuildRecordingSet(AppSettings settings) =>
        new(settings.ParseRecordingProcessNames(), StringComparer.OrdinalIgnoreCase);

    private static double ResolveEffectiveScale(AppSettings settings)
    {
        double dpiScale = NativeMethods.GetDpiForSystem() / 96.0;
        if (dpiScale <= 0)
        {
            dpiScale = 1.0;
        }

        return settings.ResolveScaleFactor(dpiScale);
    }

    private static IReadOnlyList<Rectangle> GetMonitorBounds(IReadOnlyList<Screen> screens)
    {
        var rects = new Rectangle[screens.Count];
        for (int i = 0; i < screens.Count; i++)
        {
            rects[i] = screens[i].Bounds;
        }

        return rects;
    }

    private static Icon LoadEmbeddedIcon()
    {
        using Stream? stream = Assembly.GetExecutingAssembly()
            .GetManifestResourceStream("WinPenguins.Assets.winpenguins.ico");
        return stream != null ? new Icon(stream) : (Icon)SystemIcons.Application.Clone();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            if (!_colonySavedOnExit)
            {
                SaveColonySnapshot();
                _colonySavedOnExit = true;
            }

            SystemEvents.DisplaySettingsChanged -= OnDisplaySettingsChanged;
            SystemEvents.SessionSwitch -= OnSessionSwitch;
            _windowTracker.ForegroundOrZOrderChanged -= OnForegroundOrZOrderChanged;
            _overlayHost.MouseDown -= OnOverlayMouseDown;
            _overlayHost.MouseMove -= OnOverlayMouseMove;
            _overlayHost.MouseUp -= OnOverlayMouseUp;
            _overlayHost.RightClick -= OnOverlayRightClick;
            _overlayHost.CaptureLost -= OnOverlayCaptureLost;
            _overlayContextMenu?.Dispose();
            _ambientCheckTimer.Stop();
            _ambientCheckTimer.Dispose();
            _hotkeyWindow.HotkeyPressed -= TogglePause;
            _hotkeyWindow.Dispose();
            _framePacer.Dispose();
            _trayIcon.Visible = false;
            _trayIcon.Dispose();
            _trayMenu.Dispose();
            _optionsBoldFont.Dispose();
            _overlayHost.Dispose();
            _windowTracker.Dispose();
            _audioMeter.Dispose();
            _soundService.Dispose();
            _appIcon.Dispose();
        }

        base.Dispose(disposing);
    }
}
