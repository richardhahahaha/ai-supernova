import { NextRequest, NextResponse } from 'next/server';

interface HNStory {
  id: number;
  title: string;
  url?: string;
  score: number;
  by: string;
  time: number;
}

async function fetchTopStories(count: number = 10): Promise<HNStory[]> {
  try {
    // 获取 Top Story IDs
    const topIdsResponse = await fetch(
      'https://hacker-news.firebaseio.com/v0/topstories.json'
    );
    const topIds: number[] = await topIdsResponse.json();
    const targetIds = topIds.slice(0, count);

    // 获取每个故事的详情
    const stories = await Promise.all(
      targetIds.map(async (id) => {
        const response = await fetch(
          `https://hacker-news.firebaseio.com/v0/item/${id}.json`
        );
        return response.json();
      })
    );

    return stories;
  } catch (error) {
    console.error('Failed to fetch HN stories:', error);
    return [];
  }
}

function formatNewsMessage(stories: HNStory[]): string {
  const today = new Date();
  const dateStr = today.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  let message = `📰 今日 Hacker News Top 10 热门\n`;
  message += `📅 ${dateStr}\n\n`;

  stories.forEach((story, index) => {
    const rank = index + 1;
    const url = story.url || `https://news.ycombinator.com/item?id=${story.id}`;
    
    message += `${rank}. ${story.title}\n`;
    message += `   👍 ${story.score} | 👤 ${story.by}\n`;
    message += `   🔗 ${url}\n\n`;
  });

  return message;
}

export async function GET(request: NextRequest) {
  try {
    const stories = await fetchTopStories(10);
    
    if (stories.length === 0) {
      return NextResponse.json(
        { error: 'Failed to fetch stories' },
        { status: 500 }
      );
    }

    const message = formatNewsMessage(stories);

    return NextResponse.json({
      success: true,
      date: new Date().toISOString(),
      count: stories.length,
      message,
      stories: stories.map(s => ({
        title: s.title,
        score: s.score,
        by: s.by,
        url: s.url || `https://news.ycombinator.com/item?id=${s.id}`
      }))
    });
  } catch (error) {
    console.error('Error in HN news API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const stories = await fetchTopStories(10);
    
    if (stories.length === 0) {
      return NextResponse.json(
        { error: 'Failed to fetch stories' },
        { status: 500 }
      );
    }

    const message = formatNewsMessage(stories);

    // TODO: 发送到 QQ
    // 这里可以集成 QQBot API 发送消息
    // 目前先返回格式化后的消息，由调用方处理

    return NextResponse.json({
      success: true,
      date: new Date().toISOString(),
      count: stories.length,
      message,
      qqTarget: 'D1c293e03c15698B41eacf4fdc5b32CF',
      note: '消息已生成，请通过 QQBot 发送'
    });
  } catch (error) {
    console.error('Error in HN news API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
