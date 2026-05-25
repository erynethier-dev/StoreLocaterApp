using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Helper
{
    using System.Globalization;
    using System.Text;
    using System.Text.RegularExpressions;

    public static class StringMatcher
    {
        private static readonly Regex MultiSpace = new Regex(@"\s+", RegexOptions.Compiled | RegexOptions.CultureInvariant);
        private static readonly Regex AndToken = new Regex(@"(?<!\w)(?:and|&|\+)(?!\w)", RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

        private static string Normalize(string? s, bool removePunctuation = true, bool tokenSort = true)
        {
            if (string.IsNullOrWhiteSpace(s))
                return string.Empty;

            // 1) Unicode normalize + strip diacritics
            string n = s.Normalize(NormalizationForm.FormD);
            var sb = new StringBuilder(n.Length);
            foreach (char c in n)
            {
                var cat = CharUnicodeInfo.GetUnicodeCategory(c);
                if (cat != UnicodeCategory.NonSpacingMark)
                    sb.Append(c);
            }
            n = sb.ToString().Normalize(NormalizationForm.FormC);

            // 2) Lowercase
            n = n.ToLowerInvariant();

            // 3) Normalize "&", "+", "and" to " and "
            n = AndToken.Replace(n ?? string.Empty, " and ");

            // 4) Optionally remove punctuation (keep letters/digits/space)
            if (removePunctuation)
            {
                sb.Clear();
                foreach (char c in n)
                {
                    if (char.IsLetterOrDigit(c) || char.IsWhiteSpace(c))
                        sb.Append(c);
                }
                n = sb.ToString();
            }

            // 5) Collapse whitespace
            n = MultiSpace.Replace(n ?? string.Empty, " ").Trim();

            // 6) Optional token sort (order-insensitive)
            if (tokenSort && n.Length > 0)
            {
                var tokens = n.Split(' ', StringSplitOptions.RemoveEmptyEntries);
                Array.Sort(tokens, StringComparer.Ordinal);
                n = string.Join(' ', tokens);
            }

            return n;
        }

        public static int LevenshteinDistance(string? source, string? target)
        {
            source ??= string.Empty;
            target ??= string.Empty;

            int[,] distanceMatrix = new int[source.Length + 1, target.Length + 1];

            for (int i = 0; i <= source.Length; i++) distanceMatrix[i, 0] = i;
            for (int j = 0; j <= target.Length; j++) distanceMatrix[0, j] = j;

            for (int i = 1; i <= source.Length; i++)
            {
                for (int j = 1; j <= target.Length; j++)
                {
                    int cost = (source[i - 1] == target[j - 1]) ? 0 : 1;
                    distanceMatrix[i, j] = Math.Min(
                        Math.Min(distanceMatrix[i - 1, j] + 1, distanceMatrix[i, j - 1] + 1),
                        distanceMatrix[i - 1, j - 1] + cost);
                }
            }

            return distanceMatrix[source.Length, target.Length];
        }

        public static bool Is80PercentMatch(string? source, string? target, bool tokenSort = true)
        {
            string s = Normalize(source, removePunctuation: true, tokenSort: tokenSort);
            string t = Normalize(target, removePunctuation: true, tokenSort: tokenSort);

            if (s.Length == 0 && t.Length == 0) return true;
            if (s.Length == 0 || t.Length == 0) return false;

            int distance = LevenshteinDistance(s, t);
            double similarity = 1.0 - (double)distance / Math.Max(s.Length, t.Length);
            return similarity >= 0.8;
        }
    }


}
