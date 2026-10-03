require('dotenv').config()

const bcrypt = require('bcrypt')
const { User } = require('../models/index.cjs')

const createTestUsers = async () => {
  try {
    const password = 'TestPassword123!'
    const passwordHash = await bcrypt.hash(password, 12)

    await User.destroy({
      where: {
        email: 'admin@test.com',
      },
    })

    await User.create({
      name: 'Test Admin',
      email: 'admin@test.com',
      password_hash: passwordHash,
      role: 'admin',
    })

    console.log('Test admin created successfully.')
  } catch (error) {
    console.error('Failed to create test admin:', error)
  } finally {
    await User.sequelize.close()
  }
}

createTestUsers()