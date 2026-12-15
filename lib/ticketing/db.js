
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "kayapalat_events";

if (!uri) {
  throw new Error("Missing MONGODB_URI");
}

const globalForMongo = globalThis;

const clientPromise =
  globalForMongo.mongoClientPromise ||
  new MongoClient(uri, {
    maxPoolSize: 10,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 10000,
  }).connect();

if (process.env.NODE_ENV !== "production") {
  globalForMongo.mongoClientPromise = clientPromise;
}

export async function getDB() {
  const client = await clientPromise;
  return client.db(dbName);
}

export async function getCollection(name) {
  const db = await getDB();
  return db.collection(name);
}
