// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

export interface PostDataToAPIResult {
  body: ArrayBuffer | null;
  headers: Record<string, string>;
  statusCode: number | null;
  errors: string[];
}

const formatErrorMessage = (error: any, url: string, timeout: number): string => {
  const host = new URL(url).host;
  
  if (error.name === 'AbortError') {
    return `Request to ${host} timed out after ${timeout / 1000} seconds`;
  }
  
  return `An error occurred during API call to ${host}: ${error.message}`;
};

export async function postDataToAPI(
  url: string,
  headers: Record<string, string>,
  body: Record<string, any> | FormData,
  timeout: number = 3000
): Promise<PostDataToAPIResult> {
  const errors: string[] = [];
  let responseBody: ArrayBuffer | null = null;
  const responseHeaders: Record<string, string> = {};
  let statusCode: number | null = null;

  try {
    const isFormData = body instanceof FormData;
    
    let requestHeaders: Record<string, string>;
    let requestBody: BodyInit;
    
    if (isFormData) {
      requestHeaders = Object.fromEntries(
        Object.entries(headers).filter(([key]) => 
          key.toLowerCase() !== 'content-type'
        )
      );
      requestBody = body;
    } else {
      requestHeaders = { ...headers, 'Content-Type': 'application/json' };
      requestBody = JSON.stringify(body);
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: requestHeaders,
      body: requestBody,
      signal: AbortSignal.timeout(timeout),
    });

    statusCode = response.status;

    if (!response.ok) {
      errors.push(
        `HTTP error from ${new URL(url).host}. Status: ${response.status} - ${response.statusText}`
      );
      return { body: null, headers: {}, statusCode, errors };
    }

    responseBody = await response.arrayBuffer();
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });
  } catch (error: any) {
    errors.push(formatErrorMessage(error, url, timeout));
  }

  return { body: responseBody, headers: responseHeaders, statusCode, errors };
}
