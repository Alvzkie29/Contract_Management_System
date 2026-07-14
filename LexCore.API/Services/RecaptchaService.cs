using System.Text.Json;

namespace LexCore.API.Services;

public class RecaptchaService
{
    private readonly HttpClient _http;
    private readonly IConfiguration _config;

    public RecaptchaService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _config = config;
    }

    public async Task<bool> VerifyAsync(string token)
    {
        var secret = _config["Recaptcha:SecretKey"]; 
        var response = await _http.PostAsync(
            $"https://www.google.com/recaptcha/api/siteverify?secret={secret}&response={token}",
            null);

        var json = await response.Content.ReadAsStringAsync();
        var result = JsonSerializer.Deserialize<RecaptchaResponse>(json,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        return result?.Success == true && result.Score >= 0.5;
    }

    private class RecaptchaResponse
    {
        public bool Success { get; set; }
        public float Score { get; set; }
        public string? Action { get; set; }
    }
}