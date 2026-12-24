-- Makes Markdown from Word files plain: pipe tables, compact lists, fenced code and simple image links.

local function flatten(blocks)
  local out = pandoc.List()
  local function add(inlines)
    if #inlines == 0 then return end
    if #out > 0 then out:insert(pandoc.RawInline("html", "<br>")) end
    out:extend(inlines)
  end
  local function walk(list, mark)
    for _, block in ipairs(list) do
      if block.t == "BulletList" or block.t == "OrderedList" then
        for n, item in ipairs(block.content) do
          walk(item, block.t == "BulletList" and "• " or (n .. ". "))
        end
      elseif block.t == "Para" or block.t == "Plain" or block.t == "Header" then
        local inlines = pandoc.List()
        if mark then inlines:insert(pandoc.Str(mark)) end
        for _, inline in ipairs(block.content) do
          inlines:insert(inline.t == "LineBreak" and pandoc.RawInline("html", "<br>") or inline)
        end
        add(inlines)
      else
        add(pandoc.utils.blocks_to_inlines({ block }))
      end
    end
  end
  walk(blocks)
  return { pandoc.Plain(out) }
end

function Table(tbl)
  local width = #tbl.colspecs
  local below = {} -- column -> rows still covered by a merged cell above

  local function plain_rows(rows)
    local result = pandoc.List()
    for _, row in ipairs(rows) do
      local cells, column, source = pandoc.List(), 1, 1
      while column <= width do
        if (below[column] or 0) > 0 then
          below[column] = below[column] - 1
          cells:insert(pandoc.Cell({}))
          column = column + 1
        else
          local cell = row.cells[source]
          source = source + 1
          local across = cell and cell.col_span or 1
          for offset = 0, across - 1 do
            if column <= width then
              cells:insert(pandoc.Cell(cell and offset == 0 and flatten(cell.contents) or {}))
              below[column] = cell and cell.row_span - 1 or 0
              column = column + 1
            end
          end
        end
      end
      result:insert(pandoc.Row(cells))
    end
    return result
  end

  local head = plain_rows(tbl.head.rows)
  local body = pandoc.List()
  for _, part in ipairs(tbl.bodies) do
    body:extend(plain_rows(part.head))
    body:extend(plain_rows(part.body))
  end
  body:extend(plain_rows(tbl.foot.rows))
  -- A pipe table has exactly one header row.
  if #head == 0 and #body > 0 then head:insert(body:remove(1)) end
  while #head > 1 do body:insert(1, head:remove()) end

  tbl.head = pandoc.TableHead(head)
  tbl.bodies = { { attr = pandoc.Attr(), row_head_columns = 0, head = {}, body = body } }
  tbl.foot = pandoc.TableFoot()
  tbl.colspecs = tbl.colspecs:map(function(spec) return { spec[1] } end)
  return tbl
end

local function compact(list)
  for _, item in ipairs(list.content) do
    local paragraphs = 0
    for _, block in ipairs(item) do
      if block.t ~= "BulletList" and block.t ~= "OrderedList" then paragraphs = paragraphs + 1 end
    end
    if paragraphs > 1 then return nil end
  end
  list.content = list.content:map(function(item)
    return item:map(function(block) return block.t == "Para" and pandoc.Plain(block.content) or block end)
  end)
  return list
end

BulletList = compact
OrderedList = compact

function Image(el)
  el.attr = pandoc.Attr()
  return el
end

function CodeBlock(el)
  local fence = "```"
  while el.text:find(fence, 1, true) do fence = fence .. "`" end
  return pandoc.RawBlock("markdown", fence .. (el.classes[1] or "") .. "\n" .. el.text .. "\n" .. fence)
end

function HorizontalRule()
  return pandoc.RawBlock("markdown", "---")
end
