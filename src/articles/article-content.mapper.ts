import {
  ArticleContentBlockDto,
  ArticleContentDto,
} from './dto/article-content.dto';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStoredContent(value: unknown): value is ArticleContentDto {
  return isObject(value) && value.version === 1 && Array.isArray(value.blocks);
}

function isHttpUrl(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false;
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function hasPublishableBlock(block: ArticleContentBlockDto): boolean {
  if (['paragraph', 'heading', 'quote'].includes(block.type)) {
    return typeof block.text === 'string' && block.text.trim().length > 0;
  }

  if (['image', 'embed'].includes(block.type)) {
    return isHttpUrl(block.url);
  }

  return (
    block.type === 'code' &&
    typeof block.code === 'string' &&
    block.code.trim().length > 0
  );
}

export function serializeArticleContent(
  content: ArticleContentDto | null | undefined,
): string | null {
  if (content === undefined || content === null) {
    return null;
  }

  return JSON.stringify(content);
}

export function parseArticleContent(
  rawContent: string | null,
): ArticleContentDto | null {
  if (rawContent === null || rawContent.trim().length === 0) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(rawContent);

    if (isStoredContent(parsed)) {
      return parsed;
    }
  } catch {
    return {
      version: 1,
      blocks: [
        {
          type: 'paragraph',
          text: rawContent,
        },
      ],
    };
  }

  return null;
}

export function articleHasPublishableContent(
  rawContent: string | null,
): boolean {
  const content = parseArticleContent(rawContent);

  return content?.blocks.some((block) => hasPublishableBlock(block)) ?? false;
}
