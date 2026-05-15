import mongoose from "mongoose";

export const connectDatabase = async () => {
  if (!process.env.MONGODB_URI) {
    console.log("MongoDB not configured. Reports will use browser/local fallback only.");
    return null;
  }

  try {
    const connection = await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DB_NAME || undefined
    });

    console.log(`MongoDB connected: ${connection.connection.name}`);
    return connection;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return null;
  }
};

export const isDatabaseConnected = () => mongoose.connection.readyState === 1;
