
const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from the environment variables.");
        }

        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 15000
        });

        console.log("MongoDB Connected Successfully!");
        console.log(`Database: ${mongoose.connection.name}`);

    } catch (error) {
        console.error("\nMongoDB Connection Failed!");
        console.error("Error Name:", error.name);
        console.error("Error Message:", error.message);

        if (error.reason?.servers) {
            console.error("\nMongoDB Server Connection Details:");

            for (const [address, server] of error.reason.servers) {
                console.error("Server:", address);
                console.error(
                    "Status:",
                    server.error?.message || server.type
                );
            }
        }

        console.error("\nPlease check MongoDB Atlas Network Access, DNS and connection settings.");

        process.exit(1);
    }
};

module.exports = connectDB;
