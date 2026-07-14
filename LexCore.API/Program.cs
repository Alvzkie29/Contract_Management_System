using AspNetCoreRateLimit;
using LexCore.API.Data;
using LexCore.API.Helpers;
using LexCore.API.Interfaces;
using LexCore.API.Middleware;
using LexCore.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Resend;
using Scalar.AspNetCore;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Database
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// JWT
var jwtKey = builder.Configuration["JwtSettings:SecretKey"]!;
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["JwtSettings:Issuer"],
            ValidAudience = builder.Configuration["JwtSettings:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();

// Tenant context (scoped = one per request)
builder.Services.AddScoped<ITenantContext, TenantContext>();
builder.Services.AddScoped<IClientContext, ClientContext>();
builder.Services.AddScoped<JwtHelper>();
builder.Services.AddOptions();
builder.Services.AddHttpClient<ResendClient>();
builder.Services.AddHttpClient<PayMongoService>();
builder.Services.AddHttpClient<RecaptchaService>();
builder.Services.Configure<ResendClientOptions>(options =>
{
    options.ApiToken = builder.Configuration["ResendSettings:ApiKey"]!;
});
builder.Services.AddTransient<IResend, ResendClient>();
builder.Services.AddScoped<EmailService>();

// Business services (registered after their dependencies)
builder.Services.AddScoped<ContractService>();
builder.Services.AddScoped<ApprovalService>();
builder.Services.AddScoped<PdfService>();
builder.Services.AddSingleton<CloudinaryService>();
builder.Services.AddMemoryCache();
builder.Services.Configure<IpRateLimitOptions>(
builder.Configuration.GetSection("IpRateLimiting"));
builder.Services.AddSingleton<IIpPolicyStore, MemoryCacheIpPolicyStore>();
builder.Services.AddSingleton<IRateLimitCounterStore, MemoryCacheRateLimitCounterStore>();
builder.Services.AddSingleton<IRateLimitConfiguration, RateLimitConfiguration>();
builder.Services.AddSingleton<IProcessingStrategy, AsyncKeyLockProcessingStrategy>();
builder.Services.AddInMemoryRateLimiting();

builder.Services.AddHostedService<RenewalAlertService>();

builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer((document, context, ct) =>
    {
        document.Info = new()
        {
            Title = "LexCore API",
            Version = "v1",
            Description = "Multi-Tenant Contract Management System for Law Firms"
        };
        return Task.CompletedTask;
    });
});

builder.Services.AddControllers();

builder.Services.AddCors(options =>
{
    options.AddPolicy("LexCorePolicy", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5173",           // local dev
                "https://lexcore.runasp.net" // production
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

// Scalar API UI — access at /scalar/v1
app.MapOpenApi();
app.MapScalarApiReference(options =>
{
    options.Title = "LexCore API";
    options.Theme = ScalarTheme.Purple;
});

app.UseCors("LexCorePolicy");
app.UseIpRateLimiting();
app.UseAuthentication();
app.UseMiddleware<TenantMiddleware>();
app.UseMiddleware<ClientMiddleware>();
app.UseAuthorization();

app.MapControllers();

app.Run();