import { NextResponse } from 'next/server';
import { MongoError } from 'mongodb';

/**
 * Check if error is a MongoDB connection error
 */
export function isMongoError(error: any): boolean {
  if (error instanceof MongoError) {
    return error.code === 'ECONNREFUSED' || 
           error.code === 'ETIMEDOUT' ||
           error.message?.includes('connection') ||
           error.message?.includes('MongoNetworkError');
  }
  
  if (error?.code === 'ECONNREFUSED' || error?.code === 'ETIMEDOUT') {
    return true;
  }
  
  return error?.message?.includes('Mongo') || 
         error?.message?.includes('connection') ||
         error?.message?.includes('ECONNREFUSED');
}

/**
 * Create a 503 Service Unavailable response with retry-after
 */
export function createServiceUnavailableResponse(
  message: string,
  retryAfter: number = 60
): NextResponse {
  return NextResponse.json(
    {
      error: 'Service Unavailable',
      message,
      retry_after: retryAfter,
    },
    {
      status: 503,
      headers: {
        'Retry-After': String(retryAfter),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    }
  );
}

/**
 * Create error response with appropriate status code
 */
export function createErrorResponse(
  error: any,
  defaultMessage: string = 'An error occurred',
  retryAfter?: number
): NextResponse {
  // MongoDB connection errors -> 503
  if (isMongoError(error)) {
    return createServiceUnavailableResponse(
      'Database temporarily unavailable. Using fallback data.',
      retryAfter || 60
    );
  }
  
  // Rate limiting -> 503 with retry
  if (error?.status === 429 || error?.message?.includes('rate limit')) {
    const retry = error?.retryAfter || retryAfter || 60;
    return createServiceUnavailableResponse(
      error?.message || 'Rate limit exceeded. Please retry later.',
      retry
    );
  }
  
  // Not found -> 404
  if (error?.status === 404 || error?.message?.includes('not found')) {
    return NextResponse.json(
      { error: 'Not Found', message: error?.message || 'Resource not found' },
      { status: 404 }
    );
  }
  
  // Other errors -> 500
  return NextResponse.json(
    {
      error: 'Internal Server Error',
      message: error?.message || defaultMessage,
    },
    { status: 500 }
  );
}

