using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace LexCore.API.Services;

public class PayMongoService
{
    private readonly HttpClient _http;
    private readonly IConfiguration _config;

    public PayMongoService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _config = config;

        var secretKey = config["PayMongoSettings:SecretKey"];
        var encoded = Convert.ToBase64String(Encoding.UTF8.GetBytes(secretKey + ":"));
        _http.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Basic", encoded);
        _http.BaseAddress = new Uri(config["PayMongoSettings:BaseUrl"]!);
    }

    // Create a payment link — returns checkout URL
    public async Task<(string LinkId, string CheckoutUrl)> CreatePaymentLinkAsync(
    string description,
    int amountInCentavos,
    string referenceNumber)
    {
        var linkPayload = new
        {
            data = new
            {
                attributes = new
                {
                    amount = amountInCentavos,
                    description = description,
                    remarks = referenceNumber
                }
            }
        };

        var linkContent = new StringContent(
            JsonSerializer.Serialize(linkPayload),
            Encoding.UTF8,
            "application/json");

        var linkResponse = await _http.PostAsync("/v1/links", linkContent);
        var linkBody = await linkResponse.Content.ReadAsStringAsync();

        using var linkDoc = JsonDocument.Parse(linkBody);
        var linkData = linkDoc.RootElement.GetProperty("data");
        var linkId = linkData.GetProperty("id").GetString()!;
        var checkoutUrl = linkData
                                .GetProperty("attributes")
                                .GetProperty("checkout_url")
                                .GetString()!;

        return (linkId, checkoutUrl);
    }

    // Verify a payment link is paid
    public async Task<bool> IsLinkPaidAsync(string linkId)
    {
        var response = await _http.GetAsync($"/v1/links/{linkId}");
        var body = await response.Content.ReadAsStringAsync();

        using var doc = JsonDocument.Parse(body);
        var status = doc.RootElement
                           .GetProperty("data")
                           .GetProperty("attributes")
                           .GetProperty("status")
                           .GetString();

        return status == "paid";
    }
}