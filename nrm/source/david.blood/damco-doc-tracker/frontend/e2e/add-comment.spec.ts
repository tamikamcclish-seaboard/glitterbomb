import { test, expect } from '@playwright/test';
import {
  mockAuthRoutes,
  MOCK_DOCUMENT_DETAIL,
} from './helpers/fixtures';

test.describe('Add Comment (UJ-3)', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthRoutes(page);
  });

  test('should post a comment and see it in the feed', async ({ page }) => {
    let commentPosted = false;
    const newComment = {
      id: 99,
      body: 'This looks great, proceeding with review.',
      authorName: 'Test Manager',
      authorEmail: 'manager@seaboardfoods.com',
      createdAt: '2026-04-08T14:00:00Z',
    };

    const detailAfterComment = {
      ...MOCK_DOCUMENT_DETAIL,
      comments: [...MOCK_DOCUMENT_DETAIL.comments, newComment],
    };

    let fetchCount = 0;
    await page.route('**/api/documents/1', async (route) => {
      fetchCount++;
      const detail = fetchCount <= 1 ? MOCK_DOCUMENT_DETAIL : detailAfterComment;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(detail),
      });
    });

    await page.route('**/api/documents/1/comments', async (route) => {
      commentPosted = true;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(newComment),
      });
    });

    await page.goto('/documents/1');

    // Existing comment visible
    await expect(page.getByText('Please review the security section.')).toBeVisible();

    // Post button should be disabled when textarea is empty
    const postBtn = page.getByRole('button', { name: /post/i });
    await expect(postBtn).toBeDisabled();

    // Type a comment
    const commentInput = page.getByPlaceholder(/add a comment/i);
    await commentInput.fill('This looks great, proceeding with review.');

    // Post button should now be enabled
    await expect(postBtn).toBeEnabled();

    // Click Post
    await postBtn.click();

    // New comment should appear in the feed after refetch
    await expect(page.getByText('This looks great, proceeding with review.')).toBeVisible();

    expect(commentPosted).toBe(true);
  });

  test('should show Comments heading on document detail', async ({ page }) => {
    await page.route('**/api/documents/1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_DOCUMENT_DETAIL),
      });
    });

    await page.goto('/documents/1');

    await expect(page.getByRole('heading', { name: /comments/i })).toBeVisible();
  });

  test('should show existing comments attributed to authors', async ({ page }) => {
    await page.route('**/api/documents/1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_DOCUMENT_DETAIL),
      });
    });

    await page.goto('/documents/1');

    await expect(page.getByText('Please review the security section.')).toBeVisible();
    await expect(page.getByText('Test Manager').first()).toBeVisible();
  });
});
