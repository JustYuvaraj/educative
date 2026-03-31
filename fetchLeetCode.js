import fs from 'fs';
import path from 'path';

const LEETCODE_GRAPHQL_URL = 'https://leetcode.com/graphql/';

const query = `
  query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
    problemsetQuestionList: questionList(
      categorySlug: $categorySlug
      limit: $limit
      skip: $skip
      filters: $filters
    ) {
      total: totalNum
      questions: data {
        title
        titleSlug
        difficulty
      }
    }
  }
`;

async function fetchAllProblems() {
  console.log("Starting full LeetCode problem sync (100 block pagination)...");
  let allQuestions = [];
  let skip = 0;
  const limit = 100; // Enforced hard limit per call
  let hasMore = true;
  
  try {
    while (hasMore) {
      console.log(`Fetching problems ${skip} to ${skip + limit}...`);
      
      const response = await fetch(LEETCODE_GRAPHQL_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Referer': 'https://leetcode.com/problemset/all/',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        body: JSON.stringify({
          query: query,
          variables: {
            categorySlug: "all-code-essentials",
            skip: skip,
            limit: limit,
            filters: {}
          }
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const json = await response.json();
      
      if (!json.data || !json.data.problemsetQuestionList) {
          console.error("Unexpected response structure:", json);
          break;
      }
      
      const questions = json.data.problemsetQuestionList.questions;
      const total = json.data.problemsetQuestionList.total;
      
      allQuestions = allQuestions.concat(questions);
      
      console.log(`Received ${questions.length} problems. Total so far: ${allQuestions.length} / ${total}`);

      if (allQuestions.length >= total || questions.length === 0) {
        hasMore = false;
      } else {
        skip += limit;
      }
      
      // Delay to avoid rate limiting
      await new Promise(r => setTimeout(r, 100));
    }

    const outDir = './src/data';
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }

    fs.writeFileSync(
      path.join(outDir, 'leetcode_master.json'), 
      JSON.stringify(allQuestions, null, 2)
    );
    
    console.log(`SUCCESS: Synchronized ${allQuestions.length} problems.`);
    
  } catch (error) {
    console.error("Error fetching LeetCode data:", error);
    process.exit(1);
  }
}

fetchAllProblems();
