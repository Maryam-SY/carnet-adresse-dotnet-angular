namespace CarnetAdresse.Entity
{
    /// <summary>
    /// Réponse renvoyée au front après connexion ou rafraîchissement du jeton.
    /// </summary>
    public class AuthResponse
    {
        public string Token { get; set; } = string.Empty;
        public string RefreshToken { get; set; } = string.Empty;
        public DateTime Expiration { get; set; }
        public string Username { get; set; } = string.Empty;
        public string? Email { get; set; }
        public IList<string> Roles { get; set; } = [];
    }
}
