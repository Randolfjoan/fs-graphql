const mongoose = require('mongoose')

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    unique: true,
    minlength: 5,
    trim: true,
  },
  published: {
    type: Number,
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Author',
    index: true,
  },
  genres: [{ type: String, trim: true, index: true }],
})

module.exports = mongoose.model('Book', bookSchema)
