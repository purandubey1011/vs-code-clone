const express = require('express')
const fs = require('fs/promises')
const path = require('path')
const createError = require('http-errors')

const router = express.Router()
const ROOT = path.join(__dirname, '..', 'file')

// Only allow plain names, so a request can never reach files outside the "file" folder
function safePath(name) {
  if (!name || name !== path.basename(name) || name.startsWith('.')) {
    throw createError(400, 'Invalid file name')
  }
  return path.join(ROOT, name)
}

async function listItems() {
  const items = await fs.readdir(ROOT, { withFileTypes: true })
  return items.map((item) => ({ name: item.name, isFolder: item.isDirectory() }))
}

router.get('/', async (req, res, next) => {
  try {
    res.render('index', { fileDuplicate: await listItems() })
  } catch (err) {
    next(err)
  }
})

router.get('/createFile', async (req, res, next) => {
  try {
    // "wx" fails if the file exists, so an existing file is never emptied
    await fs.writeFile(safePath(req.query.file), '', { flag: 'wx' })
    res.redirect('/')
  } catch (err) {
    next(err.code === 'EEXIST' ? createError(409, 'A file with this name already exists') : err)
  }
})

router.get('/createFolder', async (req, res, next) => {
  try {
    await fs.mkdir(safePath(req.query.file))
    res.redirect('/')
  } catch (err) {
    next(err.code === 'EEXIST' ? createError(409, 'A folder with this name already exists') : err)
  }
})

router.get('/files/:filename', async (req, res, next) => {
  try {
    const filedata = await fs.readFile(safePath(req.params.filename), 'utf8')
    res.render('fileopened', { fileDuplicate: await listItems(), filename: req.params.filename, filedata })
  } catch (err) {
    next(err.code === 'ENOENT' ? createError(404, 'File not found') : err)
  }
})

module.exports = router
