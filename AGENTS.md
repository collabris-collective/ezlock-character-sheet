# Reference page

Use the Artificer and Barbarian subclass entries in `public/reference.html` as the layout for new subclass rules. College of Creation is another example.

- Add a template whose ID is the subclass name in lowercase with spaces replaced by hyphens, followed by `-rules`. The reference browser renders it inside the subclass’s expandable card.
- Credit the source in a paragraph with a `cite` element, then display each feature directly under a heading in the form `<h4>Feature name · Class level N</h4>`, ordered by unlock level.
- Use paragraphs and lists for feature rules. Use existing responsive table markup for progression tables and stat blocks, and reserve nested expandable sections for supporting material such as a companion stat block.
- Use the site’s own spell references for linked spell names.
