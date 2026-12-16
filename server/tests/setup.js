import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { connectDB, disconnectDB } from "../src/config/db.js";

let mongoServer;

export async function setupTestDB() {
  mongoServer = await MongoMemoryServer.create({
    instance: { launchTimeout: 60000 }
  });
  await connectDB(mongoServer.getUri());
}

export async function clearTestDB() {
  const { collections } = mongoose.connection;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function teardownTestDB() {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
}
