import API_URL from '../config/config.const';

export async function getCookies() {
  const response = await fetch(`${API_URL}/cookies`, { credentials: 'include' });
  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const data = await response.json();

  return data.data;
}

// export async function getCookiesPolicybyUserId(userId: string): Promise<boolean> {
//   const response = await fetch(`${API_URL}/users/cookiePolicy/${userId}`, {
//     method: 'GET',
//     headers: {
//       'Content-Type': 'application/json',
//     },
//     credentials: 'include',
//   });
//   if (!response.ok) {
//     throw new Error(`HTTP error: ${response.status}`);
//   }

//   const data = await response.json();

//   return data.data;
// }

// cookies.service.ts
export const getCookiesPolicybyUserId = async (userId: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}/users/cookiePolicy/${userId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (response.status === 200) {
      return true;
    } else if (response.status === 400) {
      return false;
    } else {
      throw new Error(`Unexpected response status: ${response.status}`);
    }
  } catch (error) {
    console.error('Error checking cookies policy:', error);
    return false;
  }
};

export async function createCookiesPolicy(cookiesPolicy: any) {
  const response = await fetch(`${API_URL}/users/cookiePolicy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(cookiesPolicy),
  });
  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const data = await response.json();

  return data.data;
}
