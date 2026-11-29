import { test, expect } from '@playwright/test'

test.describe('Auth', () => {
  test.describe('login page', () => {
    test('shows BrandMark, PageTitle, email and password inputs', async ({ page }) => {
      await page.goto('/login')
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
      await expect(page.getByLabel('Email')).toBeVisible()
      await expect(page.getByLabel('Password')).toBeVisible()
    })

    test('clicking Explore in Demo Mode shows demo banner on /', async ({ page }) => {
      await page.goto('/login')
      await page.getByRole('button', { name: 'Explore in Demo Mode' }).click()
      await expect(page).toHaveURL('/')
      await expect(
        page.getByText('Demo Mode: changes reset on reload'),
      ).toBeVisible()
      await expect(page.getByRole('button', { name: 'Exit Demo' })).toBeVisible()
    })

    test('clicking Exit Demo clears banner and returns to unauthenticated state', async ({
      page,
    }) => {
      await page.goto('/login')
      await page.getByRole('button', { name: 'Explore in Demo Mode' }).click()
      await page.getByRole('button', { name: 'Exit Demo' }).click()
      await expect(page).toHaveURL('/login')
      await expect(
        page.getByText('Demo Mode: changes reset on reload'),
      ).not.toBeVisible()
      await expect(page.getByRole('button', { name: 'Exit Demo' })).not.toBeVisible()
      await expect(page.getByRole('link', { name: 'Sign up' })).toBeVisible()
    })
  })

  test.describe('signup page', () => {
    test('Sign up button is disabled until age 16+ checkbox is checked', async ({
      page,
    }) => {
      await page.goto('/signup')
      const signUp = page.getByRole('button', { name: 'Sign up' })
      await expect(signUp).toBeDisabled()
      await page.getByLabel("I confirm I am at least 16 years of age").click()
      await expect(signUp).not.toBeDisabled()
    })
  })

  test.describe('legal pages', () => {
    test('privacy shows heading and back link', async ({ page }) => {
      await page.goto('/privacy')
      await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
    })

    test('terms shows heading and back link', async ({ page }) => {
      await page.goto('/terms')
      await expect(page.getByRole('heading', { name: 'Terms of Stewardship' })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
    })
  })

  test.describe('onboarding', () => {
    test('steps through all 3 questions and Enter Sanctuary reaches /', async ({
      page,
    }) => {
      await page.goto('/onboarding')
      await expect(page.getByText('What deserves your attention today?')).toBeVisible()
      await page.getByRole('button', { name: 'Continue' }).click()
      await expect(page.getByText('Choose your sanctuary aesthetic')).toBeVisible()
      await page.getByRole('button', { name: 'Continue' }).click()
      await expect(page.getByText('Select your vocabulary style')).toBeVisible()
      await page.getByRole('button', { name: 'Enter Sanctuary' }).click()
      await expect(page).toHaveURL('/')
    })
  })
})
