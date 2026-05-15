import { useState } from 'react';
import './ATSChecker.css';

export default function ATSChecker() {
  const [jobDescription, setJobDescription] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setResumeFile(file);
      setError('');
    } else {
      setError('Please upload a valid PDF file');
      setResumeFile(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!jobDescription.trim()) {
      setError('Please enter a job description');
      return;
    }
    
    if (!resumeFile) {
      setError('Please upload a resume PDF');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('resume', resumeFile);
      formData.append('jobDescription', jobDescription);

      const response = await fetch('http://localhost:5000/api/analyze', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        setResult(data);
        setJobDescription('');
        setResumeFile(null);
      } else {
        setError(data.message || 'Failed to analyze resume');
      }
    } catch (err) {
      setError('Error connecting to server. Make sure backend is running on port 5000');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ats-container">
      <div className="ats-header">
        <h1>ATS Resume Checker</h1>
        <p>Check how well your resume matches the job description</p>
      </div>

      <form onSubmit={handleSubmit} className="ats-form">
        <div className="form-group">
          <label htmlFor="jobDesc">Job Description</label>
          <textarea
            id="jobDesc"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job description here..."
            rows="6"
          />
        </div>

        <div className="form-group">
          <label htmlFor="resume">Upload Resume (PDF)</label>
          <input
            id="resume"
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
          />
          {resumeFile && <p className="file-name">✓ {resumeFile.name}</p>}
        </div>

        {error && <div className="error-message">{error}</div>}

        <button type="submit" disabled={loading} className="submit-btn">
          {loading ? 'Analyzing...' : 'Analyze Resume'}
        </button>
      </form>

      {result && (
        <div className="results">
          <div className="match-score">
            <div className="score-circle">
              <span className="percentage">{result.matchPercentage}%</span>
            </div>
            <p>Match Score</p>
          </div>

          <div className="keywords-section">
            <div className="keywords-group">
              <h3>Job Keywords</h3>
              <div className="keywords">
                {result.jobKeywords.map((keyword, idx) => (
                  <span key={idx} className="keyword job-keyword">{keyword}</span>
                ))}
              </div>
            </div>

            <div className="keywords-group">
              <h3>Resume Keywords Found</h3>
              <div className="keywords">
                {result.resumeKeywords.map((keyword, idx) => (
                  <span key={idx} className="keyword resume-keyword">{keyword}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="extracted-text">
            <h3>Extracted Resume Text</h3>
            <p>{result.extractedText}</p>
          </div>
        </div>
      )}
    </div>
  );
}
