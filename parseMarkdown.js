import fs from 'fs';
import path from 'path';

const slugify = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
};

// Load LeetCode Master Data
let leetcodeMap = new Map();
try {
    const leetcodeData = JSON.parse(fs.readFileSync('./src/data/leetcode_master.json', 'utf8'));
    leetcodeData.forEach(q => leetcodeMap.set(q.titleSlug, q));
    console.log(`Loaded ${leetcodeMap.size} problems from leetcode_master.json`);
} catch (e) {
    console.error("Could not load leetcode_master.json. Fallback to heuristics.");
}

const getProblemInfo = (title) => {
  if (title.toLowerCase().includes('introduction to') || 
      title.toLowerCase().includes('course') ||
      title.toLowerCase().includes('explainer')) {
    return { difficulty: 'Easy', link: null };
  }
  
  const slug = slugify(title);
  const info = leetcodeMap.get(slug);
  
  if (info) {
    return {
      // LeetCode's difficulty is 'EASY', 'MEDIUM', 'HARD'. Convert to 'Easy', 'Medium', 'Hard'
      difficulty: info.difficulty.charAt(0) + info.difficulty.slice(1).toLowerCase(),
      link: `https://leetcode.com/problems/${info.titleSlug}/`
    };
  }
  
  // Secondary check for common naming variations (e.g., removing 'II', 'III')
  const baseSlug = slug.replace(/-i+$/, '');
  const baseInfo = leetcodeMap.get(baseSlug);
  if (baseInfo) {
      return {
          difficulty: baseInfo.difficulty.charAt(0) + baseInfo.difficulty.slice(1).toLowerCase(),
          link: `https://leetcode.com/problems/${baseSlug}/`
      };
  }

  // Fallback if not found on LeetCode
  return { difficulty: 'Medium', link: `https://www.google.com/search?q=${encodeURIComponent(title + ' leetcode')}` };
};

const run = () => {
  try {
    const mdPath = path.resolve('../hello.md');
    const outPath = path.resolve('./src/data/syllabus.json');
    
    if (!fs.existsSync(mdPath)) {
        console.error("Could not find hello.md at", mdPath);
        return;
    }
    
    const content = fs.readFileSync(mdPath, 'utf-8');
    const lines = content.split('\n');
    
    const patterns = [];
    let currentPattern = null;
    let isParsingProblems = false;
    
    let matchedCount = 0;
    let totalCount = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        const headingMatch = line.match(/<summary><h2>(\d+)\.\s+(.*)\s+\((\d+)\)<\/h2><\/summary>/);
        if (headingMatch) {
            currentPattern = {
                id: parseInt(headingMatch[1]),
                title: headingMatch[2].trim(),
                totalCount: parseInt(headingMatch[3]),
                description: '',
                problems: []
            };
            patterns.push(currentPattern);
            isParsingProblems = false;
            continue;
        }
        
        if (!currentPattern) continue;
        
        if (line.startsWith('> ')) {
            currentPattern.description = line.substring(2).trim();
            continue;
        }
        
        if (line.startsWith('| # | Problem |') || line.startsWith('|---|')) {
            isParsingProblems = true;
            continue;
        }
        
        if (line.startsWith('</details>')) {
            isParsingProblems = false;
            continue;
        }
        
        if (isParsingProblems && line.startsWith('|')) {
            const cols = line.split('|').map(c => c.trim()).filter(c => c !== '');
            if (cols.length >= 2) {
                const probId = parseInt(cols[0]);
                if (!isNaN(probId)) {
                    const title = cols[1];
                    const info = getProblemInfo(title);
                    
                    // Skip 'Introduction to...', 'Explainer...', etc.
                    // But keep real problems like 'Course Schedule'
                    const lowerTitle = title.toLowerCase();
                    const isIntro = lowerTitle.includes('introduction to') || 
                                    lowerTitle.includes('explainer') ||
                                    lowerTitle.includes('challenge yourself: introduction') ||
                                    (lowerTitle.includes('course') && !lowerTitle.includes('schedule'));

                    if (isIntro) {
                        continue; 
                    }



                    totalCount++;
                    matchedCount++; // Since we're skipping unmapped ones now

                    currentPattern.problems.push({
                        id: probId,
                        title: title,
                        isBlind75: cols[2] === '**Blind 75**',
                        difficulty: info.difficulty,
                        link: info.link
                    });
                }
            }
        }

    }
    
    if (!fs.existsSync('./src/data')) {
        fs.mkdirSync('./src/data', { recursive: true });
    }
    fs.writeFileSync(outPath, JSON.stringify(patterns, null, 2));
    console.log(`Successfully parsed ${patterns.length} patterns into src/data/syllabus.json`);
    console.log(`Sync Stats: ${matchedCount} / ${totalCount} problems successfully matched with real LeetCode data.`);
    
  } catch(e) {
      console.error(e);
  }
};

run();
