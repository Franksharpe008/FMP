import {repairs} from './repair-api.mjs'
repairs(44,[
  "import navigation follows aliases, including relative and function-local bindings",
  "ambiguous, external and unapproved imports cannot expand repair scope"
])
repairs(66,[
  "directory recovery also follows the shared import root, retaining ordinary packages"
])
