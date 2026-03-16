const bcrypt = require("bcryptjs");

const db = {
  accounts: [
    {
      firstName: "Admin",
      lastName: "User",
      email: "vrezyl@gmail.com",
      password: bcrypt.hashSync("123456", 10),
      role: "Admin",
      profile_pic:"/img/profile_vrezyl/vrezyl.jpg",
      verified: true
    }
  ],

  departments: [
    { id: "eng", name: "Engineering", description: "Software team" },
    { id: "hr", name: "HR", description: "Human Resources" }
  ],

  employees: [],
  requests: []
};

module.exports = db;