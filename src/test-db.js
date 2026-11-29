const pool = require("./db");

async function testConnection() {
  try {
    const result = await pool.query(
      "SELECT NOW() AS current_time, current_database() AS database_name"
    );

    console.log("Database connected successfully!");
    console.log("Database name:", result.rows[0].database_name);
    console.log("Current time:", result.rows[0].current_time);
  } catch (error) {
    console.error("Database connection failed:");
    console.error(error.message);
  } finally {
    await pool.end();
  }
}

testConnection();