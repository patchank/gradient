all rotations can be generalized in these two rules:

given a tile pointing up with sides left-top=AA, right-top=BB, below=CC
when rotated by 60° clockwise it becomes a tile pointing down with sides: above=AA, bottom-right=BB, bottom-left=CC

given a tile pointing down with sides above=AA, bottom-right=BB, bottom-left=CC
when rotated by 60° clockwise it becomes a tile pointing up with sides: left-top=CC, right-top=AA, below=BB

define mirror value of a side a side with the vertices interchanges, for example 1-2 is mirror value of 2-1


use this rules to confirm the valid places to set a new tile:
a tile can be set on the top-right side of another tile if its bottom-left side has the same value
a tile can be set on the top-left side of another tile if its bottom-right side has the same value
a tile can be set on the above side of another tile if its below side has the same value
a tile can be set on the bottom-left side of another tile if its top-right side has the same value
a tile can be set on the bottom-right side of another tile if its top-left side has the same value
a tile can be set on the bottom side of another tile if its above side has the same value