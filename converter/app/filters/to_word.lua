-- Pandoc drops HTML inside Markdown when it writes Word files. This turns common tags into real formatting.
-- The empty list passed to pandoc.read keeps it sandboxed, so an iframe can't make it open files or addresses.

local WRAP = {
  sub = pandoc.Subscript, sup = pandoc.Superscript, u = pandoc.Underline, ins = pandoc.Underline,
  b = pandoc.Strong, strong = pandoc.Strong, i = pandoc.Emph, em = pandoc.Emph,
  s = pandoc.Strikeout, del = pandoc.Strikeout, strike = pandoc.Strikeout,
}

local function is_html(el)
  return (el.t == "RawInline" or el.t == "RawBlock") and el.format:match("^html") ~= nil
end

function Inlines(inlines)
  local open = {}
  local level = { items = pandoc.List() }
  for _, el in ipairs(inlines) do
    local slash, tag
    if is_html(el) then
      slash, tag = el.text:match("^<(/?)%s*(%a+)")
      tag = tag and tag:lower()
    end
    if tag == "br" then
      level.items:insert(pandoc.LineBreak())
    elseif tag == "img" then
      level.items:extend(pandoc.utils.blocks_to_inlines(pandoc.read(el.text, "html", nil, {}).blocks))
    elseif tag and WRAP[tag] and slash == "" then
      table.insert(open, level)
      level = { tag = tag, items = pandoc.List() }
    elseif tag and WRAP[tag] and level.tag == tag then
      local made = WRAP[tag](level.items)
      level = table.remove(open)
      level.items:insert(made)
    else
      level.items:insert(el)
    end
  end
  -- A tag that never closes keeps its text.
  while #open > 0 do
    local inner = level.items
    level = table.remove(open)
    level.items:extend(inner)
  end
  return level.items
end

function RawBlock(el)
  if is_html(el) then
    return pandoc.read(el.text, "html", nil, {}).blocks
  end
end
