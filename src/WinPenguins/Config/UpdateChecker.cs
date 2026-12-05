using System.Net.Http;
using System.Net.Http.Headers;
using System.Text.Json;

namespace WinPenguins.Config;

public enum UpdateCheckState
{
    UpToDate,
    UpdateAvailable,
    Failed
}

public sealed record UpdateCheckResult(
    UpdateCheckState State,
    Version CurrentVersion,
    Version? LatestVersion,
    string? ReleaseTag,
    string? ReleaseUrl,
    string Message);

public static class UpdateChecker
{
    public const string LatestReleaseApiUrl = "https://api.github.com/repos/FIMARx/winpenguins/releases/latest";
    public const string ReleasesPageUrl = "https://github.com/FIMARx/winpenguins/releases";

    private static readonly HttpClient s_httpClient = CreateHttpClient();

    public static Version GetCurrentVersion()
    {
        Version? raw = typeof(UpdateChecker).Assembly.GetName().Version;
        return raw is null
            ? new Version(1, 0, 0)
            : NormalizeThreePart(raw);
    }

    public static string GetCurrentVersionText() => GetCurrentVersion().ToString(3);

    public static bool TryParseReleaseVersion(string? tagName, out Version version)
    {
        version = new Version(0, 0, 0);
        if (string.IsNullOrWhiteSpace(tagName))
        {
            return false;
        }

        string trimmed = tagName.Trim();
        if (trimmed.StartsWith('v') || trimmed.StartsWith('V'))
        {
            trimmed = trimmed[1..];
        }

        int suffixIndex = trimmed.IndexOfAny(['-', '+']);
        if (suffixIndex >= 0)
        {
            trimmed = trimmed[..suffixIndex];
        }

        if (!Version.TryParse(trimmed, out Version? parsed) || parsed is null)
        {
            return false;
        }

        version = NormalizeThreePart(parsed);
        return true;
    }

    public static UpdateCheckResult ParseGitHubReleaseJson(string json, Version currentVersion)
    {
        Version normalizedCurrent = NormalizeThreePart(currentVersion);
        if (string.IsNullOrWhiteSpace(json))
        {
            return new UpdateCheckResult(
                UpdateCheckState.Failed,
                normalizedCurrent,
                null,
                null,
                ReleasesPageUrl,
                "Received an empty response from GitHub.");
        }

        try
        {
            using JsonDocument doc = JsonDocument.Parse(json);
            JsonElement root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
            {
                return new UpdateCheckResult(
                    UpdateCheckState.Failed,
                    normalizedCurrent,
                    null,
                    null,
                    ReleasesPageUrl,
                    "Unexpected response format from GitHub.");
            }

            string? tag = root.TryGetProperty("tag_name", out JsonElement tagEl) && tagEl.ValueKind == JsonValueKind.String
                ? tagEl.GetString()
                : null;
            string? htmlUrl = root.TryGetProperty("html_url", out JsonElement urlEl) && urlEl.ValueKind == JsonValueKind.String
                ? urlEl.GetString()
                : ReleasesPageUrl;

            if (!TryParseReleaseVersion(tag, out Version latest))
            {
                return new UpdateCheckResult(
                    UpdateCheckState.Failed,
                    normalizedCurrent,
                    null,
                    tag,
                    string.IsNullOrWhiteSpace(htmlUrl) ? ReleasesPageUrl : htmlUrl,
                    "Could not read latest release version.");
            }

            string safeUrl = IsSafeGitHubUrl(htmlUrl) ? htmlUrl! : ReleasesPageUrl;
            string displayTag = string.IsNullOrWhiteSpace(tag) ? $"v{latest.ToString(3)}" : tag.Trim();

            if (latest > normalizedCurrent)
            {
                return new UpdateCheckResult(
                    UpdateCheckState.UpdateAvailable,
                    normalizedCurrent,
                    latest,
                    displayTag,
                    safeUrl,
                    $"Update available: {displayTag} (you have v{normalizedCurrent.ToString(3)})");
            }

            return new UpdateCheckResult(
                UpdateCheckState.UpToDate,
                normalizedCurrent,
                latest,
                displayTag,
                safeUrl,
                $"You're up to date (v{normalizedCurrent.ToString(3)}).");
        }
        catch (JsonException)
        {
            return new UpdateCheckResult(
                UpdateCheckState.Failed,
                normalizedCurrent,
                null,
                null,
                ReleasesPageUrl,
                "Could not parse GitHub release metadata.");
        }
    }

    public static async Task<UpdateCheckResult> CheckForUpdatesAsync(CancellationToken cancellationToken = default)
    {
        Version current = GetCurrentVersion();
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, LatestReleaseApiUrl);
            request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
            using HttpResponseMessage response = await s_httpClient.SendAsync(request, cancellationToken).ConfigureAwait(false);
            if (!response.IsSuccessStatusCode)
            {
                return new UpdateCheckResult(
                    UpdateCheckState.Failed,
                    current,
                    null,
                    null,
                    ReleasesPageUrl,
                    $"GitHub returned HTTP {(int)response.StatusCode}. Try again later.");
            }

            string json = await response.Content.ReadAsStringAsync(cancellationToken).ConfigureAwait(false);
            return ParseGitHubReleaseJson(json, current);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception)
        {
            return new UpdateCheckResult(
                UpdateCheckState.Failed,
                current,
                null,
                null,
                ReleasesPageUrl,
                "Could not reach GitHub — check your internet connection.");
        }
    }

    private static Version NormalizeThreePart(Version v) =>
        new(Math.Max(0, v.Major), Math.Max(0, v.Minor), Math.Max(0, v.Build));

    private static bool IsSafeGitHubUrl(string? url) =>
        !string.IsNullOrWhiteSpace(url) &&
        Uri.TryCreate(url, UriKind.Absolute, out Uri? uri) &&
        string.Equals(uri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase) &&
        string.Equals(uri.Host, "github.com", StringComparison.OrdinalIgnoreCase);

    private static HttpClient CreateHttpClient()
    {
        var client = new HttpClient
        {
            Timeout = TimeSpan.FromSeconds(8)
        };
        client.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("WinPenguins", GetCurrentVersionText()));
        return client;
    }
}
