using CarnetAdresse.Entity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace CarnetAdresse.Controllers
{
    /// <summary>
    /// Authentification JWT : inscription, connexion, rafraîchissement et révocation du jeton.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [AllowAnonymous]
    public class AuthenticateController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly IConfiguration _configuration;

        public AuthenticateController(
            UserManager<ApplicationUser> userManager,
            RoleManager<IdentityRole> roleManager,
            IConfiguration configuration)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _configuration = configuration;
        }

        [HttpPost("login")]
        public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginModel model)
        {
            var user = await _userManager.FindByNameAsync(model.Username!);
            if (user is null || !await _userManager.CheckPasswordAsync(user, model.Password!))
            {
                return Unauthorized(new Response { Status = "Error", Message = "Nom d'utilisateur ou mot de passe incorrect." });
            }

            var roles = await _userManager.GetRolesAsync(user);

            user.RefreshToken = GenerateRefreshToken();
            user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(RefreshTokenValidityInDays);
            await _userManager.UpdateAsync(user);

            return Ok(BuildAuthResponse(user, roles));
        }

        [HttpPost("register")]
        public async Task<ActionResult<Response>> Register([FromBody] RegisterModel model)
        {
            if (await _userManager.FindByNameAsync(model.Username!) is not null)
            {
                return Conflict(new Response { Status = "Error", Message = "Ce nom d'utilisateur est déjà pris." });
            }

            if (await _userManager.FindByEmailAsync(model.Email!) is not null)
            {
                return Conflict(new Response { Status = "Error", Message = "Cet email est déjà utilisé." });
            }

            var user = new ApplicationUser
            {
                UserName = model.Username,
                Email = model.Email,
                SecurityStamp = Guid.NewGuid().ToString()
            };

            var result = await _userManager.CreateAsync(user, model.Password!);
            if (!result.Succeeded)
            {
                return BadRequest(new Response
                {
                    Status = "Error",
                    Message = string.Join(" ", result.Errors.Select(e => e.Description))
                });
            }

            if (!await _roleManager.RoleExistsAsync(UserRoles.User))
            {
                await _roleManager.CreateAsync(new IdentityRole(UserRoles.User));
            }
            await _userManager.AddToRoleAsync(user, UserRoles.User);

            return Ok(new Response { Status = "Success", Message = "Compte créé avec succès." });
        }

        /// <summary>
        /// Échange un jeton d'accès expiré + un refresh token valide contre une nouvelle paire.
        /// </summary>
        [HttpPost("refresh-token")]
        public async Task<ActionResult<AuthResponse>> RefreshToken([FromBody] TokenModel model)
        {
            if (string.IsNullOrWhiteSpace(model.AccessToken) || string.IsNullOrWhiteSpace(model.RefreshToken))
            {
                return BadRequest(new Response { Status = "Error", Message = "Jetons manquants." });
            }

            var identity = await GetIdentityFromExpiredTokenAsync(model.AccessToken);
            var username = identity?.Name;
            var user = username is null ? null : await _userManager.FindByNameAsync(username);

            if (user is null
                || user.RefreshToken != model.RefreshToken
                || user.RefreshTokenExpiryTime <= DateTime.UtcNow)
            {
                return Unauthorized(new Response { Status = "Error", Message = "Session expirée, veuillez vous reconnecter." });
            }

            var roles = await _userManager.GetRolesAsync(user);

            // Rotation : l'ancien refresh token devient inutilisable
            user.RefreshToken = GenerateRefreshToken();
            await _userManager.UpdateAsync(user);

            return Ok(BuildAuthResponse(user, roles));
        }

        /// <summary>
        /// Déconnexion : invalide le refresh token fourni (fonctionne même si le jeton d'accès a expiré).
        /// </summary>
        [HttpPost("revoke")]
        public async Task<IActionResult> Revoke([FromBody] TokenModel model)
        {
            if (!string.IsNullOrWhiteSpace(model.RefreshToken))
            {
                var user = _userManager.Users.FirstOrDefault(u => u.RefreshToken == model.RefreshToken);
                if (user is not null)
                {
                    user.RefreshToken = null;
                    await _userManager.UpdateAsync(user);
                }
            }

            return NoContent();
        }

        private int RefreshTokenValidityInDays =>
            int.TryParse(_configuration["JWT:RefreshTokenValidityInDays"], out var days) ? days : 7;

        private AuthResponse BuildAuthResponse(ApplicationUser user, IList<string> roles)
        {
            var minutes = int.TryParse(_configuration["JWT:TokenValidityInMinutes"], out var m) ? m : 15;
            var expiration = DateTime.UtcNow.AddMinutes(minutes);

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, user.Id),
                new(ClaimTypes.Name, user.UserName!),
                new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            };
            claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));

            var descriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Issuer = _configuration["JWT:ValidIssuer"],
                Audience = _configuration["JWT:ValidAudience"],
                Expires = expiration,
                SigningCredentials = new SigningCredentials(SigningKey, SecurityAlgorithms.HmacSha256)
            };

            return new AuthResponse
            {
                Token = new JsonWebTokenHandler().CreateToken(descriptor),
                RefreshToken = user.RefreshToken!,
                Expiration = expiration,
                Username = user.UserName!,
                Email = user.Email,
                Roles = roles
            };
        }

        private async Task<ClaimsIdentity?> GetIdentityFromExpiredTokenAsync(string token)
        {
            var parameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidIssuer = _configuration["JWT:ValidIssuer"],
                ValidAudience = _configuration["JWT:ValidAudience"],
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = SigningKey,
                ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                ValidateLifetime = false // le jeton est censé être expiré ici
            };

            var result = await new JsonWebTokenHandler().ValidateTokenAsync(token, parameters);
            return result.IsValid ? result.ClaimsIdentity : null;
        }

        private SymmetricSecurityKey SigningKey =>
            new(Encoding.UTF8.GetBytes(_configuration["JWT:Secret"]!));

        private static string GenerateRefreshToken() =>
            Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
    }
}
