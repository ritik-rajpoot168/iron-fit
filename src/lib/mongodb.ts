import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/ironfit";

const options = {};

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

export const clientPromise =
  global._mongoClientPromise ??
  new MongoClient(uri, options).connect();

if (process.env.NODE_ENV !== "production") {
  global._mongoClientPromise = clientPromise;
}
