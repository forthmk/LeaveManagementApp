

using System.Security.Cryptography;

public class PasswordHasher
{
    private const int SaltSize = 16;
    private const int KeySize = 32;

    private const int Iteractions = 100_00;
    
 public static string Hash(string password)
{
    using var rng = RandomNumberGenerator.Create();
    byte[] salt = new byte[SaltSize];
    rng.GetBytes(salt);

    byte[] hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iteractions, HashAlgorithmName.SHA256, KeySize);

    var result = new byte[SaltSize + KeySize];
    Buffer.BlockCopy(salt, 0, result, 0, SaltSize);
    Buffer.BlockCopy(hash, 0, result, SaltSize, KeySize);

    return Convert.ToBase64String(result);
}

    public static bool Verify(string password, string hashed)
    {
        var stored = Convert.FromBase64String(hashed);

        // Extract salt
        var salt = new byte[SaltSize];
        Buffer.BlockCopy(stored, 0, salt, 0, SaltSize);

        var originalHash = new byte[KeySize];
        Buffer.BlockCopy(stored,SaltSize,originalHash,0,KeySize);

 
        byte[] hashToCompare = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iteractions, HashAlgorithmName.SHA256, KeySize);


        // Compare hashes in constant time
        return CryptographicOperations.FixedTimeEquals(originalHash, hashToCompare);
    }
}
