// Calculate matching percentage between job description and resume
export const calculateMatchPercentage = (jobDescription, resumeText) => {
  if (!jobDescription || !resumeText) return 0;

  // Normalize and split into words
  const jobWords = jobDescription.toLowerCase().split(/\s+/).filter(Boolean);
  const resumeWords = resumeText.toLowerCase().split(/\s+/).filter(Boolean);

  // Get unique words from job description
  const uniqueJobWords = new Set(jobWords);

  // Count matching words
  let matchedCount = 0;
  uniqueJobWords.forEach((word) => {
    if (resumeWords.some((resumeWord) => resumeWord.includes(word) || word.includes(resumeWord))) {
      matchedCount++;
    }
  });

  // Calculate percentage
  const matchPercentage = (matchedCount / uniqueJobWords.size) * 100;
  return Math.round(matchPercentage);
};

// Extract keywords from text
export const extractKeywords = (text) => {
  if (!text) return [];
  
  // Remove common stop words
  const stopWords = new Set([
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", 
    "of", "with", "is", "are", "was", "were", "be", "been", "being", "have", 
    "has", "had", "do", "does", "did", "will", "would", "could", "should", 
    "may", "might", "must", "can", "this", "that", "these", "those", "i", 
    "you", "he", "she", "it", "we", "they", "what", "which", "who", "when", 
    "where", "why", "how", "not", "as", "if", "so", "such", "than", "then"
  ]);

  const words = text
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 3 && !stopWords.has(word))
    .slice(0, 20); // Get top 20 keywords

  return [...new Set(words)];
};
