import { MongoClient, Db, Collection } from 'mongodb';
import { State, StateSchema } from '@/models/State';
import { District, DistrictSchema } from '@/models/District';
import { MgnregaMetric, MgnregaMetricSchema } from '@/models/Metric';
import { ETLRun, ETLRunSchema } from '@/models/ETLRun';

// Lazy getters for environment variables - allow them to be set after module load
function getMongoUri(): string {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Please add your Mongo URI to .env');
  }
  return uri;
}

function getDbName(): string {
  return process.env.MONGODB_DB || 'our_voice_rights';
}

let client: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;

function getClientPromise(): Promise<MongoClient> {
  if (!clientPromise) {
    const uri = getMongoUri();
    
    if (process.env.NODE_ENV === 'development') {
      const globalForMongo = global as unknown as {
        _mongoClientPromise?: Promise<MongoClient>;
      };

      if (!globalForMongo._mongoClientPromise) {
        client = new MongoClient(uri);
        globalForMongo._mongoClientPromise = client.connect();
      }
      clientPromise = globalForMongo._mongoClientPromise;
    } else {
      client = new MongoClient(uri);
      clientPromise = client.connect();
    }
  }
  return clientPromise;
}

// Connection helper - reuse across server actions/route handlers
export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  return client.db(getDbName());
}

// Get MongoDB client (for transactions, etc.)
export async function getMongoClient(): Promise<MongoClient> {
  return getClientPromise();
}

// Collections with typed helpers
export async function getStatesCollection(): Promise<Collection<State>> {
  const db = await getDb();
  return db.collection<State>('states');
}

export async function getDistrictsCollection(): Promise<Collection<District>> {
  const db = await getDb();
  return db.collection<District>('districts');
}

export async function getMgnregaMetricsCollection(): Promise<Collection<MgnregaMetric>> {
  const db = await getDb();
  return db.collection<MgnregaMetric>('mgnrega_metrics');
}

export async function getEtlRunsCollection(): Promise<Collection<ETLRun>> {
  const db = await getDb();
  return db.collection<ETLRun>('etl_runs');
}

export async function getAnalyticsCollection(): Promise<Collection<any>> {
  const db = await getDb();
  return db.collection('analytics');
}

// Model helpers with Zod validation
export async function createState(data: unknown): Promise<State> {
  const validated = StateSchema.parse(data);
  const collection = await getStatesCollection();
  const result = await collection.insertOne({
    ...validated,
    created_at: new Date(),
    updated_at: new Date(),
  } as any);
  return { ...validated, _id: result.insertedId.toString() };
}

export async function createDistrict(data: unknown): Promise<District> {
  const validated = DistrictSchema.parse(data);
  const collection = await getDistrictsCollection();
  const result = await collection.insertOne({
    ...validated,
    created_at: new Date(),
    updated_at: new Date(),
  } as any);
  return { ...validated, _id: result.insertedId.toString() };
}

export async function createMetric(data: unknown): Promise<MgnregaMetric> {
  const validated = MgnregaMetricSchema.parse(data);
  const collection = await getMgnregaMetricsCollection();
  const result = await collection.insertOne({
    ...validated,
    created_at: new Date(),
    updated_at: new Date(),
  } as any);
  return { ...validated, _id: result.insertedId.toString() };
}

export async function createETLRun(data: unknown): Promise<ETLRun> {
  const validated = ETLRunSchema.parse(data);
  const collection = await getEtlRunsCollection();
  const result = await collection.insertOne({
    ...validated,
  } as any);
  return { ...validated, _id: result.insertedId.toString() };
}

// Initialize indexes
export async function initializeIndexes() {
  console.log('[DB] Initializing indexes...');

  // States collection
  const statesCollection = await getStatesCollection();
  await statesCollection.createIndex(
    { state_code: 1 },
    { unique: true, name: 'state_code_unique_idx' }
  );

  // Districts collection - unique index on {state_code, district_code}
  const districtsCollection = await getDistrictsCollection();
  await districtsCollection.createIndex(
    { state_code: 1, district_code: 1 },
    { unique: true, name: 'state_district_unique_idx' }
  );

  // MGNREGA Metrics collection - all required indexes
  const mgnregaCollection = await getMgnregaMetricsCollection();
  
  // Unique index for district + year + month
  await mgnregaCollection.createIndex(
    { district_code: 1, year: 1, month: 1 },
    { unique: true, name: 'district_year_month_unique_idx' }
  );
  
  // Index for state + year + month queries
  await mgnregaCollection.createIndex(
    { state_code: 1, year: 1, month: 1 },
    { name: 'state_year_month_idx' }
  );
  
  // Index for recent metrics (descending)
  await mgnregaCollection.createIndex(
    { district_code: 1, year: -1, month: -1 },
    { name: 'district_year_month_desc_idx' }
  );

  // ETL Runs collection
  const etlRunsCollection = await getEtlRunsCollection();
  await etlRunsCollection.createIndex(
    { started_at: -1 },
    { name: 'started_at_desc_idx' }
  );
  await etlRunsCollection.createIndex(
    { status: 1, started_at: -1 },
    { name: 'status_started_at_idx' }
  );

  console.log('[DB] Indexes initialized successfully');
}
