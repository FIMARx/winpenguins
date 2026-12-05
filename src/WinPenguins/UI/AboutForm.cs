using System.Diagnostics;
using System.Drawing;
using System.Reflection;
using WinPenguins.Config;
using WinPenguins.Diagnostics;

namespace WinPenguins.UI;

public sealed class AboutForm : Form
{
    private static readonly Font s_baseFont = new("Segoe UI", 9.5f);
    private static readonly Font s_titleFont = new("Segoe UI Semibold", 12.5f);
    private static readonly Font s_sectionFont = new("Segoe UI Semibold", 9.5f);
    private static readonly Font s_statsFont = new("Segoe UI", 8.25f);
    private static readonly Font s_monoFont = new("Consolas", 8.5f);

    private readonly FluentPalette _palette;
    private readonly Bitmap _iconBitmap;
    private readonly CancellationTokenSource _updateCts = new();
    private readonly Func<CancellationToken, Task<UpdateCheckResult>> _checkUpdatesAsync;
    private readonly Label _updateStatusLabel;
    private readonly FluentButton _updateButton;
    private string? _availableReleaseUrl;
    private bool _disposed;

    public AboutForm(Icon appIcon, string? statsSummary = null)
        : this(appIcon, statsSummary, FluentPalette.DetectCurrent(), UpdateChecker.CheckForUpdatesAsync)
    {
    }

    internal static AboutForm CreateWithThemeForTest(
        bool isDark,
        Icon appIcon,
        string? statsSummary = null,
        Func<CancellationToken, Task<UpdateCheckResult>>? checkUpdatesAsync = null) =>
        new(appIcon, statsSummary, FluentPalette.CreateForTheme(isDark), checkUpdatesAsync ?? UpdateChecker.CheckForUpdatesAsync);

    private AboutForm(
        Icon appIcon,
        string? statsSummary,
        FluentPalette palette,
        Func<CancellationToken, Task<UpdateCheckResult>> checkUpdatesAsync)
    {
        ArgumentNullException.ThrowIfNull(appIcon);
        _palette = palette;
        _checkUpdatesAsync = checkUpdatesAsync;
        FluentUi.ApplyWindowChrome(this, palette);

        _iconBitmap = appIcon.ToBitmap();

        Text = "About WinPenguins";
        Icon = appIcon;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;
        MinimizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(560, 460);
        Font = s_baseFont;

        var root = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            Padding = new Padding(20),
            ColumnCount = 1,
            RowCount = 4,
            BackColor = palette.WindowBg
        };
        root.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        root.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        root.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        root.RowStyles.Add(new RowStyle(SizeType.AutoSize));

        var headerCard = new FluentCard(palette, new Padding(16, 14, 16, 14), new Padding(0, 0, 0, 12))
        {
            Dock = DockStyle.Top,
            AutoSize = true
        };

        var header = new TableLayoutPanel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            ColumnCount = 2,
            BackColor = palette.CardBg
        };
        header.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        header.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));

        var iconBox = new PictureBox
        {
            Image = _iconBitmap,
            Size = new Size(52, 52),
            SizeMode = PictureBoxSizeMode.Zoom,
            Margin = new Padding(0, 2, 16, 0),
            BackColor = palette.CardBg
        };

        var titlePanel = new FlowLayoutPanel
        {
            FlowDirection = FlowDirection.TopDown,
            AutoSize = true,
            WrapContents = false,
            BackColor = palette.CardBg
        };

        titlePanel.Controls.Add(new Label
        {
            Text = $"WinPenguins {UpdateChecker.GetCurrentVersionText()} (Modern Windows 11 Edition)",
            Font = s_titleFont,
            ForeColor = palette.TextPrimary,
            UseMnemonic = false,
            AutoSize = true
        });
        titlePanel.Controls.Add(new Label
        {
            Text = "Originally by Michael Vines (based on XPenguins by Robin Hogan & Pingus artwork by Joel Fauche).",
            ForeColor = palette.TextSecondary,
            UseMnemonic = false,
            AutoSize = true,
            MaximumSize = new Size(420, 0),
            Margin = new Padding(0, 4, 0, 0)
        });

        var repoLink = new LinkLabel
        {
            Text = "https://github.com/FIMARx/winpenguins",
            LinkColor = palette.Accent,
            ActiveLinkColor = palette.AccentHover,
            VisitedLinkColor = palette.Accent,
            AutoSize = true,
            Margin = new Padding(0, 6, 0, 0)
        };
        repoLink.LinkClicked += (_, _) => OpenUrl("https://github.com/FIMARx/winpenguins");
        titlePanel.Controls.Add(repoLink);

        if (!string.IsNullOrWhiteSpace(statsSummary))
        {
            titlePanel.Controls.Add(new Label
            {
                Text = statsSummary,
                Font = s_statsFont,
                ForeColor = palette.TextSecondary,
                UseMnemonic = false,
                AutoSize = true,
                MaximumSize = new Size(420, 0),
                Margin = new Padding(0, 6, 0, 0)
            });
        }

        _updateStatusLabel = new Label
        {
            Text = string.Empty,
            Font = s_statsFont,
            ForeColor = palette.TextSecondary,
            UseMnemonic = false,
            AutoSize = true,
            MaximumSize = new Size(420, 0),
            Margin = new Padding(0, 4, 0, 0),
            Visible = false
        };
        titlePanel.Controls.Add(_updateStatusLabel);

        header.Controls.Add(iconBox, 0, 0);
        header.Controls.Add(titlePanel, 1, 0);
        headerCard.Controls.Add(header);

        var licenseLabel = new Label
        {
            Text = "License (GNU General Public License v2)",
            Font = s_sectionFont,
            ForeColor = palette.TextPrimary,
            AutoSize = true,
            Margin = new Padding(2, 2, 0, 8)
        };

        var licenseCard = new FluentCard(palette, new Padding(10), new Padding(0, 0, 0, 12))
        {
            Dock = DockStyle.Fill
        };
        var gplBox = new TextBox
        {
            Dock = DockStyle.Fill,
            Multiline = true,
            ReadOnly = true,
            BorderStyle = BorderStyle.None,
            BackColor = palette.CardBg,
            ForeColor = palette.TextSecondary,
            ScrollBars = ScrollBars.Vertical,
            Font = s_monoFont,
            AccessibleName = "GNU GPL License Text",
            Text = LoadLicenseText()
        };
        licenseCard.Controls.Add(gplBox);

        var footerBar = new TableLayoutPanel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            ColumnCount = 4,
            BackColor = palette.WindowBg,
            Margin = new Padding(0, 2, 0, 0)
        };
        footerBar.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        footerBar.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        footerBar.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        footerBar.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));

        var copyDiagButton = new FluentButton(palette, primary: false)
        {
            Text = "Copy Diagnostics",
            Size = new Size(134, 32),
            Margin = new Padding(0, 0, 8, 0)
        };
        copyDiagButton.Click += (_, _) =>
        {
            try
            {
                Clipboard.SetText(DiagnosticsReporter.Default.BuildDiagnosticSnapshot(statsSummary));
                copyDiagButton.Text = "Copied!";
            }
            catch
            {
                copyDiagButton.Text = "Copy Failed";
            }
        };

        _updateButton = new FluentButton(palette, primary: false)
        {
            Text = "Check for Updates",
            Size = new Size(148, 32),
            Margin = new Padding(0)
        };
        _updateButton.Click += OnCheckUpdatesClick;

        var okButton = new FluentButton(palette, primary: true)
        {
            Text = "OK",
            DialogResult = DialogResult.OK,
            Size = new Size(96, 32),
            Anchor = AnchorStyles.Right,
            Margin = new Padding(0)
        };

        footerBar.Controls.Add(copyDiagButton, 0, 0);
        footerBar.Controls.Add(_updateButton, 1, 0);
        footerBar.Controls.Add(okButton, 3, 0);

        root.Controls.Add(headerCard, 0, 0);
        root.Controls.Add(licenseLabel, 0, 1);
        root.Controls.Add(licenseCard, 0, 2);
        root.Controls.Add(footerBar, 0, 3);

        AcceptButton = okButton;
        CancelButton = okButton;
        Controls.Add(root);
        Shown += (_, _) =>
        {
            gplBox.SelectionLength = 0;
            okButton.Focus();
        };
    }

    internal string UpdateStatusText => _updateStatusLabel.Text;
    internal string UpdateButtonText => _updateButton.Text;
    internal Task TriggerUpdateCheckForTestAsync() => RunUpdateCheckAsync();

    private async void OnCheckUpdatesClick(object? sender, EventArgs e)
    {
        if (!string.IsNullOrWhiteSpace(_availableReleaseUrl))
        {
            OpenUrl(_availableReleaseUrl);
            return;
        }

        await RunUpdateCheckAsync();
    }

    private async Task RunUpdateCheckAsync()
    {
        if (IsDisposed || Disposing)
        {
            return;
        }

        _updateButton.Enabled = false;
        _updateButton.Text = "Checking...";
        _updateStatusLabel.ForeColor = _palette.TextSecondary;
        _updateStatusLabel.Text = "Checking GitHub Releases...";
        _updateStatusLabel.Visible = true;

        try
        {
            UpdateCheckResult result = await _checkUpdatesAsync(_updateCts.Token);
            if (IsDisposed || Disposing)
            {
                return;
            }

            _updateStatusLabel.Text = result.Message;
            if (result.State == UpdateCheckState.UpdateAvailable)
            {
                _availableReleaseUrl = result.ReleaseUrl ?? UpdateChecker.ReleasesPageUrl;
                _updateStatusLabel.ForeColor = _palette.Accent;
                string label = string.IsNullOrWhiteSpace(result.ReleaseTag)
                    ? "Open Release"
                    : $"Get {result.ReleaseTag}";
                _updateButton.Text = label;
                _updateButton.Width = Math.Max(148, TextRenderer.MeasureText(label, _updateButton.Font).Width + 24);
            }
            else
            {
                _updateStatusLabel.ForeColor = result.State == UpdateCheckState.UpToDate
                    ? _palette.SuccessText
                    : _palette.TextSecondary;
                _updateButton.Text = "Check for Updates";
            }
        }
        catch (OperationCanceledException)
        {
            // Form closed while checking.
        }
        catch
        {
            if (!IsDisposed && !Disposing)
            {
                _updateStatusLabel.ForeColor = _palette.TextSecondary;
                _updateStatusLabel.Text = "Could not check for updates.";
                _updateButton.Text = "Check for Updates";
            }
        }
        finally
        {
            if (!IsDisposed && !Disposing)
            {
                _updateButton.Enabled = true;
            }
        }
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing && !_disposed)
        {
            _disposed = true;
            _updateCts.Cancel();
            _updateCts.Dispose();
            _iconBitmap.Dispose();
        }

        base.Dispose(disposing);
    }

    private static string LoadLicenseText()
    {
        try
        {
            using Stream? stream = Assembly.GetExecutingAssembly()
                .GetManifestResourceStream("WinPenguins.Assets.COPYING.txt");
            if (stream != null)
            {
                using var reader = new StreamReader(stream);
                return reader.ReadToEnd();
            }
        }
        catch
        {
            // Fallback message below.
        }

        return "Released under the GNU General Public License v2. See COPYING.txt for details.";
    }

    private static void OpenUrl(string url)
    {
        try
        {
            using Process? proc = Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
        }
        catch
        {
            // Ignore shell launch failures.
        }
    }
}
