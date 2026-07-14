# ---- Build stage ----
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy csproj first for layer caching (restore only re-runs if this file changes)
COPY LexCore.API.csproj ./
RUN dotnet restore "LexCore.API.csproj"

# Copy the rest of the source and publish
COPY . .
RUN dotnet publish "LexCore.API.csproj" -c Release -o /app/publish --no-restore

# ---- Runtime stage ----
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# ASP.NET Core listens on 8080 by default in these official images
EXPOSE 8080

COPY --from=build /app/publish .

ENTRYPOINT ["dotnet", "LexCore.API.dll"]