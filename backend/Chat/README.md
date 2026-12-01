# Chat backend configuration

The repository contains only `appsettings.example.json`; copy it to
`appsettings.json` for local non-secret settings if needed. Local
`appsettings*.json` files are ignored by Git.

In Development, store credentials and the JWT signing key in User Secrets:

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Database=chat_app;Uid=your_user;Pwd=your_new_password;" --project backend\Chat\Chat.csproj
dotnet user-secrets set "Jwt:Key" "replace_with_a_random_secret_at_least_32_bytes_long" --project backend\Chat\Chat.csproj
```

Set `Jwt:Key` to a random secret of at least 32 UTF-8 bytes. For deployments,
provide settings through environment variables instead, using double
underscores for nested keys (for example, `ConnectionStrings__DefaultConnection`
and `Jwt__Key`).

The database password previously committed to Git must be rotated. Rewriting
Git history does not invalidate a credential that was already exposed.
