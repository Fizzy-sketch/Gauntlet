-- Makes an Aseprite file from a sprite sheet of the levels area. Owner: Tony.
-- The file gets one frame for each frame of the sheet, the time of each frame
-- from the manifest, and the Gauntlet palette. It is saved beside the sheet.
--
-- Run it from the root of the repo:
--   aseprite -b --script-param sheet=src/levels/assets/marsh/<name>.png \
--     --script src/levels/assets/tools/sheet-to-aseprite.lua
--
-- To write the sheet again after you draw:
--   aseprite -b <name>.aseprite --sheet <name>.png --sheet-type horizontal

local PALETTE = "design/palette/gauntlet-64.gpl"

local sheet = app.params["sheet"]
if not sheet then
  error("Give the sheet: --script-param sheet=<path to the PNG>")
end
local folder, name = sheet:match("^(.*)/([^/]+)$")
local width, height = name:match("%-(%d+)x(%d+)%.png$")
if not width then
  error("The file name must end in -<width>x<height>.png: " .. name)
end

local function entry_of(file)
  local manifest = io.open(folder .. "/manifest.json", "r")
  if not manifest then
    return nil
  end
  local data = json.decode(manifest:read("a"))
  manifest:close()
  for _, asset in ipairs(data.assets) do
    if asset.file == file then
      return asset
    end
  end
  return nil
end

local sprite = app.open(sheet)
if not sprite then
  error("Aseprite could not open " .. sheet)
end
app.command.ImportSpriteSheet {
  ui = false,
  type = SpriteSheetType.HORIZONTAL,
  frameBounds = Rectangle(0, 0, tonumber(width), tonumber(height)),
  padding = Size(0, 0),
  partialTiles = false,
}
sprite = app.sprite

local entry = entry_of(name)
local fps = entry and entry.fps or 8
for i, frame in ipairs(sprite.frames) do
  local hold = entry and entry.holds and entry.holds[i] or 1
  frame.duration = hold / fps
end

sprite:loadPalette(PALETTE)
local target = sheet:gsub("%.png$", ".aseprite")
sprite:saveAs(target)
print(target .. ": " .. #sprite.frames .. " frames of " .. width .. "x" .. height)
