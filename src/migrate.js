
const fs = require("fs");
const path = require("path");
const pool = require("./db");

async function runMigration() {
  try {
    const schemaPath = path.join(
      __dirname,
      "../migrations/schema.sql"
    );

    const schema = fs.readFileSync(schemaPath, "utf8");

    await pool.query(schema);

    console.log("Database tables created successfully!");
  } catch (error) {
    console.error("Migration failed:");
    console.error(error.message);
  } finally {
    await pool.end();
  }
}

runMigration();
