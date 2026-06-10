import mongoose from "mongoose";

declare global {
  var _mongooseConnection: Promise<typeof mongoose> | undefined;
}

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is required");
  }

  if (!global._mongooseConnection) {
    global._mongooseConnection = mongoose.connect(uri, {
      bufferCommands: false,
    });
  }

  return global._mongooseConnection;
}
