using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Win32;
using WinPenguins.Engine;

namespace WinPenguins.Config;

public sealed record SavedPenguinProfile(
    int CharacterId,
    [property: JsonConverter(typeof(JsonStringEnumConverter))] PenguinTemperament Temperament,
    [property: JsonConverter(typeof(JsonStringEnumConverter))] PenguinQuirk Quirk,
    [property: JsonConverter(typeof(JsonStringEnumConverter))] PenguinSubType SubType,
    float Mood,
    string? CustomName = null);

public static class SettingsStore
{
    private const string RunKeyPath = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string AppRunValueName = "WinPenguins";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true
    };

    public static string SettingsDirectory =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "WinPenguins");

    public static string SettingsFilePath => Path.Combine(SettingsDirectory, "settings.json");

    public static string ColonyFilePath => Path.Combine(SettingsDirectory, "colony.json");

    public static AppSettings Load()
    {
        try
        {
            if (File.Exists(SettingsFilePath))
            {
                string json = File.ReadAllText(SettingsFilePath);
                AppSettings? loaded = JsonSerializer.Deserialize<AppSettings>(json, JsonOptions);
                if (loaded != null)
                {
                    loaded.Normalize();
                    loaded.LaunchAtStartup = IsLaunchAtStartupEnabled();
                    return loaded;
                }
            }
        }
        catch
        {
            // Fall back to defaults if config file is corrupted or unreadable.
        }

        var defaults = new AppSettings();
        defaults.LaunchAtStartup = IsLaunchAtStartupEnabled();
        return defaults;
    }

    public static void Save(AppSettings settings)
    {
        settings.Normalize();
        Directory.CreateDirectory(SettingsDirectory);
        string json = JsonSerializer.Serialize(settings, JsonOptions);
        File.WriteAllText(SettingsFilePath, json);
        ApplyLaunchAtStartup(settings.LaunchAtStartup);
    }

    public static IReadOnlyList<SavedPenguinProfile> LoadColony(string? filePath = null)
    {
        string path = filePath ?? ColonyFilePath;
        try
        {
            if (File.Exists(path))
            {
                string json = File.ReadAllText(path);
                List<SavedPenguinProfile>? loaded = JsonSerializer.Deserialize<List<SavedPenguinProfile>>(json, JsonOptions);
                if (loaded is { Count: > 0 })
                {
                    return loaded.Take(AppSettings.MaxPenguins).ToArray();
                }
            }
        }
        catch
        {
            // Ignore malformed or inaccessible colony files and spawn fresh characters.
        }

        return Array.Empty<SavedPenguinProfile>();
    }

    public static void SaveColony(IReadOnlyList<SavedPenguinProfile> profiles, string? filePath = null)
    {
        string path = filePath ?? ColonyFilePath;
        try
        {
            string? dir = Path.GetDirectoryName(path);
            if (!string.IsNullOrWhiteSpace(dir))
            {
                Directory.CreateDirectory(dir);
            }

            string json = JsonSerializer.Serialize(profiles.Take(AppSettings.MaxPenguins), JsonOptions);
            File.WriteAllText(path, json);
        }
        catch
        {
            // Ignore IO errors gracefully so shutdown never fails.
        }
    }

    public static bool IsLaunchAtStartupEnabled()
    {
        try
        {
            using RegistryKey? key = Registry.CurrentUser.OpenSubKey(RunKeyPath, writable: false);
            return key?.GetValue(AppRunValueName) is string val && !string.IsNullOrWhiteSpace(val);
        }
        catch
        {
            return false;
        }
    }

    public static void ApplyLaunchAtStartup(bool enabled)
    {
        try
        {
            using RegistryKey? key = Registry.CurrentUser.OpenSubKey(RunKeyPath, writable: true);
            if (key == null)
            {
                return;
            }

            if (enabled)
            {
                string? exePath = Environment.ProcessPath;
                if (!string.IsNullOrWhiteSpace(exePath))
                {
                    key.SetValue(AppRunValueName, $"\"{exePath}\"");
                }
            }
            else
            {
                key.DeleteValue(AppRunValueName, throwOnMissingValue: false);
            }
        }
        catch
        {
            // Ignore registry permission issues gracefully.
        }
    }
}
