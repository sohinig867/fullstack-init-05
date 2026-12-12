const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../database/database");
 
// USER REGISTRATION
exports.register = (req, res) => {
  try {
    const { name, email, password } = req.body;
 
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }
 
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Invalid email address"
      });
    }
 
    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters"
      });
    }
 
    const existingUser = db.prepare(
      "SELECT id FROM users WHERE email = ?"
    ).get(email);
 
    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }
 
    const hashedPassword = bcrypt.hashSync(password, 12);
 
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, 'user')
    `);
 
    const result = insertUser.run(
      name, email, hashedPassword
    );
 
    res.status(201).json({
      message: "Registration successful",
      user: {
        id: result.lastInsertRowid,
        name,
        email,
        role: "user"
      }
    });
 
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Registration failed"
    });
  }
};
 
// USER LOGIN
exports.login = (req, res) => {
  try {
    const { email, password } = req.body;
 
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }
 
    const user = db.prepare(
      "SELECT * FROM users WHERE email = ?"
    ).get(email);
 
    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }
 
    const isMatch = bcrypt.compareSync(
      password, user.password
    );
 
    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }
 
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1h"
      }
    );
 
    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
 
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Login failed"
    });
  }
};
