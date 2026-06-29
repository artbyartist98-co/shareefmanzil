import { Expense, StartingCash, Subscription, SavingsGoal } from '../types';

/**
 * Searches for the budget tracker spreadsheet in Google Drive.
 */
export async function findSpreadsheet(accessToken: string): Promise<string | null> {
  const query = encodeURIComponent("(name = 'Shareef Manzil Expense Recorder' or name = 'Budget & Cash Flow Tracker') and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false");
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Failed to search spreadsheet: ${res.statusText}`);
    }
    const data = await res.json();
    if (data.files && data.files.length > 0) {
      return data.files[0].id;
    }
    return null;
  } catch (error) {
    console.error('Error finding spreadsheet:', error);
    throw error;
  }
}

/**
 * Creates a new spreadsheet with the budget tracker structure.
 */
export async function createSpreadsheet(accessToken: string): Promise<string> {
  const url = 'https://sheets.googleapis.com/v4/spreadsheets';
  const body = {
    properties: {
      title: 'Shareef Manzil Expense Recorder',
    },
    sheets: [
      { properties: { title: 'StartingCash' } },
      { properties: { title: 'Expenses' } },
      { properties: { title: 'Subscriptions' } },
      { properties: { title: 'SavingsGoals' } },
    ],
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`Failed to create spreadsheet: ${res.statusText}`);
    }

    const data = await res.json();
    const spreadsheetId = data.spreadsheetId;

    // Initialize headers for all sheets
    await initializeHeaders(accessToken, spreadsheetId);

    return spreadsheetId;
  } catch (error) {
    console.error('Error creating spreadsheet:', error);
    throw error;
  }
}

/**
 * Populates header rows for a new spreadsheet.
 */
async function initializeHeaders(accessToken: string, spreadsheetId: string): Promise<void> {
  const ranges = [
    { range: 'StartingCash!A1:C1', values: [['id', 'date', 'amount']] },
    { range: 'Expenses!A1:E1', values: [['id', 'date', 'name', 'amount', 'category']] },
    { range: 'Subscriptions!A1:F1', values: [['id', 'name', 'cost', 'billingCycle', 'category', 'nextBillingDate']] },
    { range: 'SavingsGoals!A1:C1', values: [['id', 'month', 'goalAmount']] },
  ];

  for (const { range, values } of ranges) {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`;
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values }),
    });
    if (!res.ok) {
      console.error(`Failed to initialize headers for range ${range}`);
    }
  }
}

/**
 * Loads all data from the spreadsheet.
 */
export async function loadAllData(accessToken: string, spreadsheetId: string): Promise<{
  expenses: Expense[];
  startingCash: StartingCash[];
  subscriptions: Subscription[];
  savingsGoals: SavingsGoal[];
}> {
  const ranges = ['StartingCash!A:C', 'Expenses!A:E', 'Subscriptions!A:F', 'SavingsGoals!A:C'];
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?ranges=${ranges.join('&ranges=')}`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      throw new Error(`Failed to load data: ${res.statusText}`);
    }

    const data = await res.json();
    const valueRanges = data.valueRanges || [];

    const startingCash: StartingCash[] = [];
    const expenses: Expense[] = [];
    const subscriptions: Subscription[] = [];
    const savingsGoals: SavingsGoal[] = [];

    // 1. Parse StartingCash
    const cashValues = valueRanges[0]?.values || [];
    if (cashValues.length > 1) {
      // Skip header
      for (let i = 1; i < cashValues.length; i++) {
        const row = cashValues[i];
        if (row[0] && row[1]) {
          startingCash.push({
            id: row[0],
            date: row[1],
            amount: parseFloat(row[2] || '0'),
          });
        }
      }
    }

    // 2. Parse Expenses
    const expenseValues = valueRanges[1]?.values || [];
    if (expenseValues.length > 1) {
      for (let i = 1; i < expenseValues.length; i++) {
        const row = expenseValues[i];
        if (row[0] && row[1]) {
          expenses.push({
            id: row[0],
            date: row[1],
            name: row[2] || '',
            amount: parseFloat(row[3] || '0'),
            category: row[4] || 'Other',
          });
        }
      }
    }

    // 3. Parse Subscriptions
    const subValues = valueRanges[2]?.values || [];
    if (subValues.length > 1) {
      for (let i = 1; i < subValues.length; i++) {
        const row = subValues[i];
        if (row[0] && row[1]) {
          subscriptions.push({
            id: row[0],
            name: row[1],
            cost: parseFloat(row[2] || '0'),
            billingCycle: (row[3] === 'yearly' ? 'yearly' : 'monthly') as 'monthly' | 'yearly',
            category: row[4] || 'Subscriptions',
            nextBillingDate: row[5] || '',
          });
        }
      }
    }

    // 4. Parse SavingsGoals
    const goalValues = valueRanges[3]?.values || [];
    if (goalValues.length > 1) {
      for (let i = 1; i < goalValues.length; i++) {
        const row = goalValues[i];
        if (row[0] && row[1]) {
          savingsGoals.push({
            id: row[0],
            month: row[1],
            goalAmount: parseFloat(row[2] || '0'),
          });
        }
      }
    }

    return {
      expenses,
      startingCash,
      subscriptions,
      savingsGoals,
    };
  } catch (error) {
    console.error('Error loading all data from sheets:', error);
    throw error;
  }
}

/**
 * Overwrites a sheet's content (clear and rewrite) to perform deletions, additions or modifications.
 */
export async function syncSheetData(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  headers: string[],
  dataRows: any[][]
): Promise<void> {
  try {
    // 1. Clear the sheet range
    const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetName}!A1:Z1000:clear`;
    await fetch(clearUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    // 2. Write new rows
    const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetName}!A1?valueInputOption=USER_ENTERED`;
    const values = [headers, ...dataRows];

    const res = await fetch(writeUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values }),
    });

    if (!res.ok) {
      throw new Error(`Failed to sync sheet ${sheetName}: ${res.statusText}`);
    }
  } catch (error) {
    console.error(`Error syncing sheet ${sheetName}:`, error);
    throw error;
  }
}
