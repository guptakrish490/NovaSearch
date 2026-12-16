const STOP_WORDS = new Set([
    // Articles
    "a", "an", "the",

    // Prepositions
    "about", "above", "across", "after", "against", "along",
    "among", "around", "at", "before", "behind", "below",
    "beneath", "beside", "between", "beyond", "by", "down",
    "during", "for", "from", "in", "inside", "into", "near",
    "of", "off", "on", "onto", "out", "outside", "over",
    "through", "throughout", "to", "toward", "under", "underneath",
    "until", "up", "upon", "with", "within", "without",

    // Conjunctions
    "and", "but", "or", "nor", "so", "yet",
    "although", "because", "since", "unless", "while", "whereas",

    // Pronouns
    "i", "me", "my", "mine", "myself",
    "we", "us", "our", "ours", "ourselves",
    "you", "your", "yours", "yourself", "yourselves",
    "he", "him", "his", "himself",
    "she", "her", "hers", "herself",
    "it", "its", "itself",
    "this", "they", "them", "their", "theirs", "themselves",
    "who", "whom", "whose", "which", "that",

    // Auxiliary and common verbs
    "am", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "having",
    "do", "does", "did", "doing",
    "can", "could", "may", "might", "must",
    "shall", "should", "will", "would",

    // Common adverbs
    "again", "already", "also", "always", "ever", "never",
    "here", "there", "everywhere", "somewhere", "nowhere",
    "just", "more", "most", "less", "least",
    "very", "quite", "rather", "really", "too",
    "often", "sometimes", "usually", "however",
    "therefore", "thus", "hence",

    // Quantifiers and determiners
    "all", "any", "both", "each", "either", "enough",
    "every", "few", "many", "much", "neither",
    "no", "none", "other", "others", "several",
    "some", "such", "another", "same",

    // Question words
    "what", "when", "where", "why", "how",
    "whatever", "whenever", "wherever",

    // Common conversational / filler words
    "get", "got", "go", "going", "gone",
    "make", "made", "making",
    "take", "taken", "taking",
    "want", "wants", "wanted",
    "like", "well", "okay",
    "thing", "things",
    "something", "anything", "nothing", "everything",

    // Other common words
    "as", "if", "not", "only", "own", "per",
    "than", "then", "once", "still",
    "it's", "don't", "doesn't", "didn't",
    "isn't", "aren't", "wasn't", "weren't",
    "won't", "wouldn't", "can't", "couldn't",
    "shouldn't", "mustn't",
]);

export const removeStopWords = (tokens: string[]): string[] => {
    return tokens.filter((token) => {
        if (STOP_WORDS.has(token)) return false;

        // Remove tokens consisting entirely of numbers.
        if (/^\p{N}+$/u.test(token)) return false;

        return true;
    });
};
