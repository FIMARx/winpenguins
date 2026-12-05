using System.Drawing;
using WinPenguins.Engine;

namespace WinPenguins.UI;

internal sealed class RenamePenguinDialog : Form
{
    private static readonly Font s_baseFont = new("Segoe UI", 9.5f);
    private static readonly Font s_titleFont = new("Segoe UI Semibold", 11.5f);
    private static readonly Font s_descFont = new("Segoe UI", 8.5f);

    public string? EnteredName { get; private set; }

    public RenamePenguinDialog(Icon appIcon, PenguinPersonality personality)
        : this(appIcon, personality, FluentPalette.DetectCurrent())
    {
    }

    internal static RenamePenguinDialog CreateWithThemeForTest(bool isDark, Icon appIcon, PenguinPersonality personality) =>
        new(appIcon, personality, FluentPalette.CreateForTheme(isDark));

    private RenamePenguinDialog(Icon appIcon, PenguinPersonality personality, FluentPalette palette)
    {
        ArgumentNullException.ThrowIfNull(appIcon);
        ArgumentNullException.ThrowIfNull(personality);
        FluentUi.ApplyWindowChrome(this, palette);

        Text = "Rename Penguin";
        Icon = appIcon;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;
        MinimizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(390, 184);
        Font = s_baseFont;

        var root = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            Padding = new Padding(18),
            ColumnCount = 1,
            RowCount = 4,
            BackColor = palette.WindowBg
        };
        root.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        root.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        root.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        root.RowStyles.Add(new RowStyle(SizeType.Percent, 100));

        var titleLbl = new Label
        {
            Text = $"Rename {personality.Name}",
            Font = s_titleFont,
            ForeColor = palette.TextPrimary,
            UseMnemonic = false,
            AutoSize = true,
            Margin = new Padding(0, 0, 0, 2)
        };

        var subLbl = new Label
        {
            Text = $"Default name: {personality.DefaultName} · {PenguinPersonality.GetTemperamentLabel(personality.Temperament)} & {PenguinPersonality.GetQuirkLabel(personality.Quirk)}",
            Font = s_descFont,
            ForeColor = palette.TextSecondary,
            UseMnemonic = false,
            AutoSize = true,
            Margin = new Padding(0, 0, 0, 12)
        };

        var nameBox = new TextBox
        {
            Font = s_baseFont,
            MaxLength = PenguinPersonality.MaxCustomNameLength,
            Text = personality.Name,
            AccessibleName = "Penguin Name"
        };
        Control inputHost = FluentUi.WrapTextBox(nameBox, palette, new Padding(0, 0, 0, 14));

        var footer = new TableLayoutPanel
        {
            Dock = DockStyle.Bottom,
            AutoSize = true,
            ColumnCount = 4,
            BackColor = palette.WindowBg,
            Margin = new Padding(0)
        };
        footer.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        footer.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        footer.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        footer.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));

        var resetBtn = new FluentButton(palette, primary: false)
        {
            Text = "Reset Default",
            Size = new Size(116, 32),
            Margin = new Padding(0)
        };
        resetBtn.Click += (_, _) =>
        {
            EnteredName = null;
            DialogResult = DialogResult.OK;
            Close();
        };

        var cancelBtn = new FluentButton(palette, primary: false)
        {
            Text = "Cancel",
            DialogResult = DialogResult.Cancel,
            Size = new Size(82, 32),
            Margin = new Padding(0, 0, 8, 0)
        };

        var saveBtn = new FluentButton(palette, primary: true)
        {
            Text = "Save",
            Size = new Size(82, 32),
            Margin = new Padding(0)
        };
        saveBtn.Click += (_, _) =>
        {
            EnteredName = nameBox.Text;
            DialogResult = DialogResult.OK;
            Close();
        };

        footer.Controls.Add(resetBtn, 0, 0);
        footer.Controls.Add(cancelBtn, 2, 0);
        footer.Controls.Add(saveBtn, 3, 0);

        root.Controls.Add(titleLbl, 0, 0);
        root.Controls.Add(subLbl, 0, 1);
        root.Controls.Add(inputHost, 0, 2);
        root.Controls.Add(footer, 0, 3);

        AcceptButton = saveBtn;
        CancelButton = cancelBtn;
        Controls.Add(root);

        Shown += (_, _) =>
        {
            nameBox.SelectAll();
            nameBox.Focus();
        };
    }
}
