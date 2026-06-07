import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // Get API key from headers
  const apiKey = request.headers.get('api-key');
  
  if (!apiKey) {
    return NextResponse.json(
      { error: 'Missing Hevy API Key in headers' },
      { status: 400 }
    );
  }

  try {
    const workouts: any[] = [];
    const pageSize = 10; // Max allowed page size by Hevy API is 10
    
    // 1. Fetch the first page to get page count and initial data
    const firstPageUrl = `https://api.hevyapp.com/v1/workouts?page=1&pageSize=${pageSize}`;
    const firstPageResponse = await fetch(firstPageUrl, {
      method: 'GET',
      headers: {
        'api-key': apiKey,
        'accept': 'application/json',
      },
    });

    if (!firstPageResponse.ok) {
      const status = firstPageResponse.status;
      if (status === 401) {
        return NextResponse.json(
          { error: 'Invalid Hevy API Key. Please verify your settings.' },
          { status: 401 }
        );
      }
      return NextResponse.json(
        { error: `Hevy API responded with status ${status}` },
        { status }
      );
    }

    const firstPageData = await firstPageResponse.json();
    
    if (firstPageData.workouts && Array.isArray(firstPageData.workouts)) {
      workouts.push(...firstPageData.workouts);
    }

    const pageCount = firstPageData.page_count || 1;
    
    // 2. Fetch the remaining pages if any
    if (pageCount > 1) {
      const fetchPromises = [];
      
      for (let page = 2; page <= pageCount; page++) {
        const url = `https://api.hevyapp.com/v1/workouts?page=${page}&pageSize=${pageSize}`;
        fetchPromises.push(
          fetch(url, {
            method: 'GET',
            headers: {
              'api-key': apiKey,
              'accept': 'application/json',
            },
          }).then(async (res) => {
            if (!res.ok) {
              throw new Error(`Failed to fetch page ${page}: status ${res.status}`);
            }
            return res.json();
          })
        );
      }

      // Fetch remaining pages in parallel for speed
      const results = await Promise.all(fetchPromises);
      for (const data of results) {
        if (data.workouts && Array.isArray(data.workouts)) {
          workouts.push(...data.workouts);
        }
      }
    }

    // Sort workouts by start_time descending (newest first)
    workouts.sort((a, b) => {
      const dateA = new Date(a.start_time).getTime();
      const dateB = new Date(b.start_time).getTime();
      return dateB - dateA;
    });

    return NextResponse.json({ workouts });
    
  } catch (error: any) {
    console.error('Error fetching workouts from Hevy API:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
