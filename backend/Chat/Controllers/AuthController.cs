using Microsoft.AspNetCore.Mvc;
using Chat.Models;
using Chat.Services;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace Chat.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly IConfiguration _configuration;

        public AuthController(IAuthService authService, IConfiguration configuration)
        {
            _authService = authService;
            _configuration = configuration;
        }

        [HttpPost("register")]
        public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest request)
        {
            if (string.IsNullOrEmpty(request.Login) || string.IsNullOrEmpty(request.Password))
            {
                return BadRequest(new AuthResponse 
                { 
                    Success = false, 
                    Message = "Логин и пароль обязательны" 
                });
            }

            if (request.Login.Length < 3)
            {
                return BadRequest(new AuthResponse 
                { 
                    Success = false, 
                    Message = "Логин должен содержать минимум 3 символа" 
                });
            }

            if (request.Password.Length < 6)
            {
                return BadRequest(new AuthResponse 
                { 
                    Success = false, 
                    Message = "Пароль должен содержать минимум 6 символов" 
                });
            }

            var result = await _authService.RegisterAsync(request);
            
            if (!result.Success)
                return BadRequest(result);

            return Ok(result);
        }

        [HttpPost("login")]
        public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest request)
        {
            if (string.IsNullOrEmpty(request.Login) || string.IsNullOrEmpty(request.Password))
            {
                return BadRequest(new AuthResponse 
                { 
                    Success = false, 
                    Message = "Логин и пароль обязательны" 
                });
            }

            var result = await _authService.LoginAsync(request);
            
            if (!result.Success)
                return Unauthorized(result);

            if (result.User is null)
            {
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new AuthResponse { Success = false, Message = "Не удалось получить данные пользователя" });
            }

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, result.User.Id.ToString()),
                new Claim(ClaimTypes.Name, result.User.Login)
            };
            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddHours(1),
                signingCredentials: credentials);
            result.Token = new JwtSecurityTokenHandler().WriteToken(token);

            return Ok(result);
        }
    }
}