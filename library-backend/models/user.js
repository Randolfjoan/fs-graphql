const mongoose = require('mongoose')

const sanitizeUser = (_doc, ret) => {
  delete ret.passwordHash
  delete ret.__v
  return ret
}

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    minlength: 3,
    trim: true,
  },
  favoriteGenre: {
    type: String,
    required: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    select: false,
  },
})

userSchema.set('toJSON', { virtuals: true, transform: sanitizeUser })
userSchema.set('toObject', { virtuals: true, transform: sanitizeUser })

module.exports = mongoose.model('User', userSchema)
